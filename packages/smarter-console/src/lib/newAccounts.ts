/**
 * The Add New Account page's rows: reading them from a CSV file or a spreadsheet's cells, and checking and creating them
 * with the account api. See smarter.apps.core.account.api.web.new_accounts.
 */
import { gettext, interpolate } from "@smarter/common";

import type {
  AdministeredAccount,
  ConsoleCookies,
  NewAccount,
  NewAccountDefaults,
  NewAccountResult,
  NewAccountsOptions,
  NewAccountsRequest,
  NewAccountsResponse,
} from "@/contract.gen";
import { ACCOUNT_API } from "@/lib/account";
import { getJson, postJson } from "@/lib/api";
import { sendInChunks, type BatchRow } from "@/lib/batch";
import { browserCountry, countryCurrency } from "@/lib/regions";
import { columnField, isNo, parseCells } from "@/lib/spreadsheet";

export const NEW_ACCOUNTS_API_URL = `${ACCOUNT_API}/new-accounts/`;

/** The most accounts that one request checks or creates, so that the page shows results as they arrive. */
export const ACCOUNT_CHUNK_SIZE = 25;

/** A row of the page: an account, with what the api said about it, if it was asked since the row last changed. */
export type NewAccountRow = NewAccount & BatchRow<NewAccountResult>;

/** The fields of a row that are on or off. */
const SWITCH_FIELDS = ["isActive", "useSharedResources"] as const;

export type AccountSwitchField = (typeof SWITCH_FIELDS)[number];

/** The fields of a row that are text. */
export type AccountTextField = Exclude<keyof NewAccount, AccountSwitchField>;

export function isSwitchField(field: keyof NewAccount): field is AccountSwitchField {
  return (SWITCH_FIELDS as readonly string[]).includes(field);
}

/** What shareScope has for an account that shares with the accounts under it. */
export const SHARE_WITH_SELF = "self";

/** What shareScope has for an account that shares with one that the user couldn't choose, and that they may keep. */
export const SHARE_UNCHANGED = "unchanged";

/**
 * The regional settings that a new account starts with: the platform's, with the country that the user's browser is set
 * to, and its currency.
 */
export function regionalDefaults(options: NewAccountsOptions, country = browserCountry()): NewAccountDefaults {
  const { defaults, countries, currencies } = options;
  if (!country || !countries.includes(country)) return defaults;
  const currency = countryCurrency(country);
  if (!currency || !currencies.includes(currency)) return defaults;
  return { ...defaults, country, currency };
}

/** An empty account, with these regional settings. */
export function makeAccountRow(defaults: NewAccountDefaults, values: Partial<NewAccount> = {}): NewAccountRow {
  return {
    id: crypto.randomUUID(),
    companyName: "",
    accountNumber: "",
    parent: "",
    shareScope: "",
    useSharedResources: true,
    isActive: true,
    ...defaults,
    phoneNumber: "",
    address1: "",
    address2: "",
    city: "",
    state: "",
    postalCode: "",
    ...values,
    result: null,
  };
}

/** Whether an account has neither a name nor a number: the other fields alone make no account. */
export function isBlankAccount(row: NewAccount): boolean {
  return !row.companyName.trim() && !row.accountNumber.trim();
}

/** The CSV file's columns, as the template names them. */
const COLUMNS: Record<keyof NewAccount, string> = {
  companyName: "company_name",
  accountNumber: "account_number",
  parent: "parent",
  shareScope: "share_scope",
  useSharedResources: "use_shared_resources",
  isActive: "is_active",
  country: "country",
  language: "language",
  timezone: "timezone",
  currency: "currency",
  phoneNumber: "phone_number",
  address1: "address1",
  address2: "address2",
  city: "city",
  state: "state",
  postalCode: "postal_code",
};

/** A CSV file to start from: the header that names the columns. */
export const TEMPLATE_URL = `data:text/csv;charset=utf-8,${encodeURIComponent(`${Object.values(COLUMNS).join(",")}\r\n`)}`;

/** The names that a header may give each column, in lower case, without spaces and punctuation. */
const COLUMN_NAMES: Record<keyof NewAccount, readonly string[]> = {
  companyName: ["companyname", "company", "accountname", "name"],
  accountNumber: ["accountnumber", "number"],
  parent: ["parent", "parentaccount", "parentaccountnumber"],
  shareScope: ["sharescope", "sharewith", "sharedwith"],
  useSharedResources: ["usesharedresources", "useshared"],
  isActive: ["isactive", "active"],
  country: ["country", "countrycode"],
  language: ["language"],
  timezone: ["timezone"],
  currency: ["currency"],
  phoneNumber: ["phonenumber", "phone", "telephone"],
  address1: ["address1", "address", "addressline1", "street"],
  address2: ["address2", "addressline2"],
  city: ["city", "town"],
  state: ["state", "province", "region", "stateorregion"],
  postalCode: ["postalcode", "postcode", "zipcode", "zip"],
};

const DEFAULT_COLUMNS: (keyof NewAccount)[] = ["companyName", "accountNumber"];

/**
 * The accounts of a CSV file, or of cells copied from a spreadsheet.
 *
 * With a header, its names say which column is which, in any order, and other columns are ignored. Without one, the
 * columns are the company name and the account number, which may be left out. An empty cell leaves the default.
 *
 * @param text - The text.
 * @param defaults - The platform's regional settings.
 * @param separator - What separates the cells, or undefined to tell it from the first line. Copied cells are separated
 * by tabs: a comma in one is part of a name.
 * @returns A row for each account.
 * @throws Error, with a message for the user, if it has no accounts, or its columns can't be recognized.
 */
export function parseNewAccounts(text: string, defaults: NewAccountDefaults, separator?: string): NewAccountRow[] {
  let cells = parseCells(text, separator);
  let columns: (keyof NewAccount | null)[] = DEFAULT_COLUMNS;
  const header = (cells[0] ?? []).map((cell) => columnField(cell, COLUMN_NAMES));
  if (header.includes("companyName")) {
    columns = header;
    cells = cells.slice(1);
  } else if (cells.some((values) => values.length > DEFAULT_COLUMNS.length)) {
    throw new Error(
      gettext("Its columns weren't recognized. Add a first row that names them, as the template has it."),
    );
  }
  if (cells.length === 0) throw new Error(gettext("There are no accounts in it."));
  return cells.map((values) => {
    const row = makeAccountRow(defaults);
    columns.forEach((field, index) => {
      const value = values[index];
      if (!field || !value) return;
      if (isSwitchField(field)) row[field] = !isNo(value);
      else row[field] = value;
    });
    if (row.shareScope.toLowerCase() === SHARE_WITH_SELF) row.shareScope = SHARE_WITH_SELF;
    return row;
  });
}

/** An account that another may share with, and how to name it. */
export interface Audience {
  value: string;
  label: string;
}

/**
 * Who an account may share its resources with: nobody, the accounts under it, those under its parent or under an
 * account above that, and, for a superuser, everyone.
 *
 * @param parent - Its parent, with the accounts above it, or null.
 * @param options - The page's options.
 */
export function shareAudiences(parent: AdministeredAccount | null, options: NewAccountsOptions): Audience[] {
  const under = gettext("Every account under %(name)s");
  const ancestors = parent ? [parent, ...parent.ancestors] : [];
  const audiences = [
    { value: "", label: gettext("Nobody else") },
    { value: SHARE_WITH_SELF, label: gettext("The accounts under this one") },
    ...ancestors.map(({ accountNumber, name }) => ({ value: accountNumber, label: interpolate(under, { name }) })),
  ];
  if (options.everyone) {
    audiences.push({ value: options.everyone.accountNumber, label: gettext("Every account on the platform") });
  }
  return audiences;
}

/**
 * The ids of the rows whose company name, in any case, or account number an earlier row has. The api checks each
 * account against those that exist, not against the other rows.
 */
export function duplicateAccountIds(rows: NewAccountRow[]): Set<string> {
  const names = new Set<string>();
  const numbers = new Set<string>();
  const duplicates = new Set<string>();
  for (const row of rows) {
    const name = row.companyName.trim().toLowerCase();
    const number = row.accountNumber.trim();
    if ((name && names.has(name)) || (number && numbers.has(number))) duplicates.add(row.id);
    names.add(name);
    numbers.add(number);
  }
  return duplicates;
}

/** The choices on the page. */
export function fetchNewAccountsOptions(signal?: AbortSignal): Promise<NewAccountsOptions> {
  return getJson<NewAccountsOptions>(NEW_ACCOUNTS_API_URL, signal);
}

/** A row as the api takes it. */
function toNewAccount(row: NewAccountRow): NewAccount {
  const fields = Object.keys(COLUMNS) as (keyof NewAccount)[];
  return Object.fromEntries(fields.map((field) => [field, row[field]])) as unknown as NewAccount;
}

/**
 * Checks or creates accounts, some at a time.
 *
 * @param cookies - The cookie names and domain, from the session.
 * @param rows - The rows.
 * @param dryRun - Whether to only check them.
 * @param onResults - Called after each request, with the results of its rows, by the rows' ids.
 * @throws ApiError if a request fails: the rows after it weren't sent.
 */
export async function postNewAccounts(
  cookies: ConsoleCookies,
  rows: NewAccountRow[],
  dryRun: boolean,
  onResults: (results: Map<string, NewAccountResult>) => void,
): Promise<void> {
  await sendInChunks(
    rows,
    ACCOUNT_CHUNK_SIZE,
    async (chunk) => {
      // the contract's type of a list that has at least one account: a chunk is never empty.
      const accounts = chunk.map(toNewAccount) as NewAccountsRequest["accounts"];
      const body: NewAccountsRequest = { dryRun, accounts };
      const response = await postJson<NewAccountsResponse>(NEW_ACCOUNTS_API_URL, body, cookies);
      return response.results;
    },
    onResults,
  );
}
