/**
 * The Add New User page's rows: reading them from a CSV file or a spreadsheet's cells, filling in their usernames, and
 * checking and adding them with the account api. See smarter.apps.core.account.api.web.new_users.
 */
import { gettext } from "@smarter/common";

import type {
  ConsoleCookies,
  NewUser,
  NewUserResult,
  NewUsersOptions,
  NewUsersRequest,
  NewUsersResponse,
} from "@/contract.gen";
import { ACCOUNT_API } from "@/lib/account";
import { getJson, postJson } from "@/lib/api";
import { sendInChunks, type BatchRow } from "@/lib/batch";
import { columnField, isNo, isYes, parseCells } from "@/lib/spreadsheet";

export const NEW_USERS_API_URL = `${ACCOUNT_API}/new-users/`;

/**
 * The most users that one request adds. The backend sends each welcome email while the request waits, so a class is
 * added a few users at a time, and the page shows each one's result as it arrives.
 */
export const ADD_CHUNK_SIZE = 5;

/** A row of the page: a user, with what the api said about them, if it was asked since the row last changed. */
export type NewUserRow = NewUser & BatchRow<NewUserResult>;

/** The fields of a row that are text. */
export type TextField = Exclude<keyof NewUser, "role" | "isAccountAdmin" | "isTest" | "sendPasswordEmail">;

const TEXT_FIELDS: readonly TextField[] = ["email", "username", "firstName", "lastName", "password"];

/** A row, empty except for the given values. */
export function makeRow(values: Partial<NewUser> = {}): NewUserRow {
  return {
    id: crypto.randomUUID(),
    email: "",
    username: "",
    firstName: "",
    lastName: "",
    password: "",
    role: "user",
    isAccountAdmin: false,
    isTest: false,
    sendPasswordEmail: false,
    ...values,
    result: null,
  };
}

/** Whether nothing has been entered in a row. */
export function isBlank(row: NewUser): boolean {
  return TEXT_FIELDS.every((field) => !row[field].trim());
}

/** Whether a row's user is in the account: nothing is left to do for them. */
export function isDone(row: NewUserRow): boolean {
  return row.result !== null && ["created", "added", "member"].includes(row.result.status);
}

/** Whether a row's user was checked, and can be added. */
export function isReady(row: NewUserRow): boolean {
  return row.result !== null && ["new", "existing"].includes(row.result.status);
}

/** The names that a header may give each column, in lower case, without spaces and punctuation. */
const COLUMN_NAMES: Record<keyof NewUser, readonly string[]> = {
  email: ["email", "emailaddress", "mail"],
  username: ["username", "user", "login"],
  firstName: ["firstname", "first", "givenname"],
  lastName: ["lastname", "last", "surname", "familyname"],
  password: ["password"],
  role: ["role"],
  isAccountAdmin: ["isaccountadmin", "accountadmin"],
  isTest: ["istest", "testuser", "test"],
  sendPasswordEmail: ["sendpasswordemail", "passwordemail", "emailpassword", "emailthepassword"],
};

/** The columns of rows without a header: with three, the username is left out. */
function defaultColumns(cellCount: number): (keyof NewUser)[] {
  if (cellCount === 3) return ["email", "firstName", "lastName"];
  return [
    "email",
    "username",
    "firstName",
    "lastName",
    "password",
    "role",
    "isAccountAdmin",
    "isTest",
    "sendPasswordEmail",
  ];
}

/** A role, as a file names it. Anything else than staff, admin and superuser is an ordinary user. */
function parseRole(value: string): NewUser["role"] {
  const role = value.toLowerCase();
  if (role === "superuser") return "superuser";
  if (role === "staff" || role === "admin") return "staff";
  return "user";
}

/**
 * The users of a CSV file, or of cells copied from a spreadsheet.
 *
 * With a header, its names say which column is which, in any order, and other columns are ignored. Without one, the
 * columns are those of defaultColumns(), in its order.
 *
 * @param text - The text.
 * @param sendsPasswordEmail - Whether a user whose row doesn't say is emailed their password.
 * @returns A row for each user.
 * @throws Error, with a message for the user, if it has no users, or its columns can't be recognized.
 */
export function parseNewUsers(text: string, sendsPasswordEmail = false): NewUserRow[] {
  let cells = parseCells(text);
  if (cells.length === 0) throw new Error(gettext("There are no users in it."));
  const header = cells[0].map((cell) => columnField(cell, COLUMN_NAMES));
  let columns: (keyof NewUser | null)[];
  if (header.includes("email")) {
    columns = header;
    cells = cells.slice(1);
  } else if (cells[0][0].includes("@")) {
    columns = defaultColumns(cells[0].length);
  } else {
    throw new Error(
      gettext(
        "Its columns weren't recognized. Add a first row that names them: email, username, first name, last name.",
      ),
    );
  }
  if (cells.length === 0) throw new Error(gettext("There are no users in it."));
  return cells.map((values) => {
    const row = makeRow({ sendPasswordEmail: sendsPasswordEmail });
    columns.forEach((field, index) => {
      const value = values[index] ?? "";
      if (field === "role") row.role = parseRole(value);
      else if (field === "isAccountAdmin" || field === "isTest") row[field] = isYes(value);
      else if (field === "sendPasswordEmail") row[field] = sendsPasswordEmail ? !isNo(value) : isYes(value);
      else if (field) row[field] = value;
    });
    return row;
  });
}

/**
 * A username made from a name: the first letter of the first name, then the last name, e.g. alovelace for Ada
 * Lovelace, in plain lower-case letters and digits.
 */
export function suggestUsername(firstName: string, lastName: string): string {
  const plain = (name: string) =>
    name
      .normalize("NFD")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  return plain(firstName).slice(0, 1) + plain(lastName);
}

/**
 * The rows, without blank ones, with a username for each that has none. A suggestion that another row has already
 * gets a number, e.g. jchen2.
 */
export function withUsernames(rows: NewUserRow[]): NewUserRow[] {
  const filled = rows.filter((row) => !isBlank(row));
  const taken = new Set(filled.map((row) => row.username.trim().toLowerCase()));
  return filled.map((row) => {
    if (row.username.trim()) return row;
    const suggestion = suggestUsername(row.firstName, row.lastName);
    if (!suggestion) return row;
    let username = suggestion;
    for (let number = 2; taken.has(username); number += 1) username = `${suggestion}${number}`;
    taken.add(username);
    return { ...row, username };
  });
}

/**
 * The ids of the rows whose username or email address an earlier row has, in any case. The api checks each user
 * against those who exist, not against the other rows.
 */
export function duplicateRowIds(rows: NewUserRow[]): Set<string> {
  const usernames = new Set<string>();
  const emails = new Set<string>();
  const duplicates = new Set<string>();
  for (const row of rows) {
    const username = row.username.trim().toLowerCase();
    const email = row.email.trim().toLowerCase();
    if ((username && usernames.has(username)) || (email && emails.has(email))) duplicates.add(row.id);
    usernames.add(username);
    emails.add(email);
  }
  return duplicates;
}

/** The user's choices on the page, which go with every request. */
export type NewUsersChoices = Pick<NewUsersRequest, "accountNumber" | "language">;

/**
 * What the user may do on the page.
 *
 * @param accountNumber - The account that a link to the page names, to start with, or empty.
 * @param signal - Aborts the request.
 */
export function fetchNewUsersOptions(accountNumber: string, signal?: AbortSignal): Promise<NewUsersOptions> {
  const query = accountNumber ? `?${new URLSearchParams({ account: accountNumber })}` : "";
  return getJson<NewUsersOptions>(`${NEW_USERS_API_URL}${query}`, signal);
}

/** A row as the api takes it. */
function toNewUser(row: NewUserRow): NewUser {
  const { username, email, firstName, lastName, password, role, isAccountAdmin, isTest, sendPasswordEmail } = row;
  return { username, email, firstName, lastName, password, role, isAccountAdmin, isTest, sendPasswordEmail };
}

/**
 * Checks or adds rows, a few at a time.
 *
 * @param cookies - The cookie names and domain, from the session.
 * @param choices - The account and the language.
 * @param rows - The rows.
 * @param dryRun - Whether to only check them.
 * @param chunkSize - The most rows in one request.
 * @param onResults - Called after each request, with the results so far of its rows, by the rows' ids.
 * @throws ApiError if a request fails: the rows after it weren't sent.
 */
export async function postNewUsers(
  cookies: ConsoleCookies,
  choices: NewUsersChoices,
  rows: NewUserRow[],
  dryRun: boolean,
  chunkSize: number,
  onResults: (results: Map<string, NewUserResult>) => void,
): Promise<void> {
  await sendInChunks(
    rows,
    chunkSize,
    async (chunk) => {
      // the contract's type of a list that has at least one user: a chunk is never empty.
      const users = chunk.map(toNewUser) as NewUsersRequest["users"];
      const body: NewUsersRequest = { ...choices, dryRun, users };
      const response = await postJson<NewUsersResponse>(NEW_USERS_API_URL, body, cookies);
      return response.results;
    },
    onResults,
  );
}
