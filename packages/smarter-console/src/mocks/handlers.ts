/** MSW handlers of the console's backend calls, for the stories and tests. */
import { http, HttpResponse } from "msw";

import type {
  AccountDetail,
  ChangeUserAccountRequest,
  ConsoleSession,
  FindUsersRequest,
  LeavingAccount,
  NewAccount,
  NewAccountResult,
  NewAccountsOptions,
  NewAccountsRequest,
  NewUserResult,
  NewUsersOptions,
  NewUsersRequest,
  SaveUserRequest,
  UserDetail,
} from "@/contract.gen";
import { DOODLE_API_URL, SESSION_API_URL } from "@/lib/const";
import { ADMINISTERED_ACCOUNTS_API_URL } from "@/lib/administeredAccounts";
import {
  ACCOUNT_EDITOR_API_URL,
  FIND_USERS_API_URL,
  SHARED_IN_USE_API_URL,
  USER_ACCOUNTS_API_URL,
  USER_EDITOR_API_URL,
} from "@/lib/editor";
import { NEW_ACCOUNTS_API_URL } from "@/lib/newAccounts";
import { SHARING_MAP_API_URL } from "@/lib/sharingMap";
import { USER_PERMISSION_MAP_API_URL } from "@/lib/userPermissionMap";
import { NEW_USERS_API_URL } from "@/lib/newUsers";
import { REGIONS_API_URL } from "@/lib/regions";
import {
  accountDetail,
  administeredAccounts,
  countryRegions,
  memberDetail,
  newAccountsOptions,
  newUsersOptions,
  readOnlyDetail,
  sharedResourcesInUse,
  sharingMap,
  superuserDetail,
  userDetail,
  userPermissionMap,
  userSession,
  visitorSession,
} from "@/mocks/fixtures";

/** GET /api/web/session/ answers with this session. */
export function sessionHandler(session: ConsoleSession) {
  return http.get(SESSION_API_URL, () => HttpResponse.json(session));
}

export const userSessionHandler = sessionHandler(userSession);
export const visitorSessionHandler = sessionHandler(visitorSession);

/** GET /api/web/session/ fails. */
export const sessionErrorHandler = http.get(SESSION_API_URL, () =>
  HttpResponse.json({ error: "Server error" }, { status: 500 }),
);

/** The account api answers with this session after signing in, out or up. */
export function accountSessionHandler(url: string, session: ConsoleSession) {
  return http.post(url, () => HttpResponse.json(session));
}

/** The account api refuses with these errors and status. */
export function accountErrorsHandler(
  url: string,
  detail: string,
  fieldErrors: Record<string, string[]> = {},
  status = 400,
) {
  return http.post(url, () => HttpResponse.json({ detail, fieldErrors }, { status }));
}

/** GET /api/v1/doodles/today/ answers with a holiday's doodle. See smarter.apps.frontoffice.doodle.contract.models. */
export const doodleHandler = http.get(DOODLE_API_URL, () =>
  HttpResponse.json({
    date: "2026-11-08",
    region: "south-asia",
    theme: "diwali",
    title: "Diwali",
    caption: "Happy Diwali!",
    altText: "Glowing diyas line the ground below a Smarter LLMClient.",
    linkUrl: "https://en.wikipedia.org/wiki/Diwali",
    imageUrl: "/static/doodle/base.svg",
    isDefault: false,
    aiCredit: "",
    learnHowUrl: "https://docs.smarter.sh/",
    animated: false,
    showCaption: true,
  }),
);

/** A doodle that the Smarter Doodle Artist drew, as GET /api/v1/doodles/2026-11-19/mx/ returns it. */
export const drawnDoodle = {
  date: "2026-11-19",
  region: "mx",
  theme: "ai-2026-11-19-mx-revolution-day-1a2b3c4d",
  title: "Revolution Day",
  caption: "Happy Revolution Day!",
  altText: "Paper flags in green, white and red hang above a Smarter LLMClient.",
  linkUrl: "https://en.wikipedia.org/wiki/Mexican_Revolution",
  imageUrl: "/static/doodle/base.svg",
  isDefault: false,
  aiCredit: "drawn",
  learnHowUrl: "https://docs.smarter.sh/",
  animated: false,
  showCaption: true,
};

/** GET /api/v1/doodles/<date>/<region>/ answers with drawnDoodle on its day and region, and 404 on any other. */
export const doodleByDayHandler = http.get("/api/v1/doodles/:date/:region/", ({ params }) =>
  params.date === drawnDoodle.date && params.region === drawnDoodle.region
    ? HttpResponse.json(drawnDoodle)
    : HttpResponse.json({ detail: "Not found." }, { status: 404 }),
);

/** The accounts that the pages below suggest: those whose name contains the text, or whose number starts with it. */
export const administeredAccountsHandler = http.get(ADMINISTERED_ACCOUNTS_API_URL, ({ request }) => {
  const text = (new URL(request.url).searchParams.get("q") ?? "").toLowerCase();
  const accounts = administeredAccounts.filter(
    ({ name, accountNumber }) => name.toLowerCase().includes(text) || accountNumber.startsWith(text),
  );
  return HttpResponse.json({ accounts });
});

/** What the settings in the form result in. A new account needs a parent, as for a staff user. */
export const sharingMapHandler = http.get(SHARING_MAP_API_URL, ({ request }) => {
  const { searchParams } = new URL(request.url);
  if (!searchParams.get("account") && !searchParams.get("parent")) {
    return HttpResponse.json({ detail: "Choose a parent account.", fieldErrors: {} }, { status: 400 });
  }
  const useSharedResources = searchParams.get("useSharedResources") === "true";
  return HttpResponse.json(sharingMap(searchParams.get("shareScope") ?? "", useSharedResources));
});

/** The diagram of a user's permissions, from the form's settings. A role of "owner" is refused. */
export const userPermissionMapHandler = http.get(USER_PERMISSION_MAP_API_URL, ({ request }) => {
  const { searchParams } = new URL(request.url);
  const role = (["user", "staff", "superuser"] as const).find((name) => name === searchParams.get("role"));
  if (!role) {
    return HttpResponse.json({ detail: "Invalid request.", fieldErrors: {} }, { status: 400 });
  }
  const settings = {
    role,
    isActive: searchParams.get("isActive") === "true",
    isAccountAdmin: searchParams.get("isAccountAdmin") === "true",
    isTest: searchParams.get("isTest") === "true",
  };
  return HttpResponse.json(userPermissionMap(settings));
});

/**
 * The Add New User page's api. An email address that starts with "taken" is another user's, and one that starts with
 * "existing" is a user's who will join the account.
 *
 * @param options - What the user may do.
 * @param requests - Collects the requests' bodies, for a test.
 */
export function newUsersHandlers(options: NewUsersOptions = newUsersOptions, requests: NewUsersRequest[] = []) {
  return [
    administeredAccountsHandler,
    http.get(NEW_USERS_API_URL, () => HttpResponse.json(options)),
    http.post(NEW_USERS_API_URL, async ({ request }) => {
      const body = (await request.json()) as NewUsersRequest;
      requests.push(body);
      const results = body.users.map((user): NewUserResult => {
        if (user.email.startsWith("taken")) {
          return { status: "refused", message: "This username belongs to a user with another email address." };
        }
        const exists = user.email.startsWith("existing");
        if (body.dryRun) return { status: exists ? "existing" : "new", message: "" };
        return { status: exists ? "added" : "created", message: "" };
      });
      return HttpResponse.json({ results });
    }),
  ];
}

/**
 * The Add New Account page's api. A company name that starts with "Taken" is another account's. An account without a
 * number gets 1111-0000-0000, or 1111-0000-0001 for the request's second, and so on.
 *
 * @param options - The page's choices.
 * @param requests - Collects the requests' bodies, for a test.
 */
export function newAccountsHandlers(
  options: NewAccountsOptions = newAccountsOptions,
  requests: NewAccountsRequest[] = [],
) {
  return [
    administeredAccountsHandler,
    http.get(REGIONS_API_URL, ({ request }) => {
      const country = new URL(request.url).searchParams.get("country") ?? "";
      return HttpResponse.json(countryRegions[country] ?? { regions: [] });
    }),
    sharingMapHandler,
    http.get(NEW_ACCOUNTS_API_URL, () => HttpResponse.json(options)),
    http.post(NEW_ACCOUNTS_API_URL, async ({ request }) => {
      const body = (await request.json()) as NewAccountsRequest;
      requests.push(body);
      const results = body.accounts.map(({ companyName, accountNumber }, index): NewAccountResult => {
        if (companyName.startsWith("Taken")) {
          return { status: "refused", message: "Another account has this company name.", accountNumber };
        }
        if (body.dryRun) return { status: "new", message: "", accountNumber };
        const number = accountNumber || `1111-0000-${String(index).padStart(4, "0")}`;
        return { status: "created", message: "", accountNumber: number };
      });
      return HttpResponse.json({ results });
    }),
  ];
}

/**
 * The Account page's api. Every account has the given one's values, with its own name and number, and 0000-0000-0000
 * doesn't exist. A company name that starts with "Taken" is refused.
 *
 * @param detail - The user's own account.
 * @param requests - Collects the accounts that are saved, for a test.
 */
export function accountEditorHandlers(detail: AccountDetail = accountDetail, requests: NewAccount[] = []) {
  let saved = detail;
  return [
    ...newAccountsHandlers(),
    http.get(SHARED_IN_USE_API_URL, () => HttpResponse.json(sharedResourcesInUse)),
    http.get(ACCOUNT_EDITOR_API_URL, ({ request }) => {
      const number = new URL(request.url).searchParams.get("account");
      if (number === "0000-0000-0000") {
        const message = "This account doesn't exist, or you don't administer it.";
        return HttpResponse.json({ detail: message, fieldErrors: {} }, { status: 404 });
      }
      const other = administeredAccounts.find(({ accountNumber }) => accountNumber === number);
      if (!other || number === saved.account.accountNumber) return HttpResponse.json(saved);
      const account = { ...saved.account, companyName: other.name, accountNumber: other.accountNumber, parent: "" };
      return HttpResponse.json({ ...saved, account: { ...account, shareScope: "" } });
    }),
    http.post(ACCOUNT_EDITOR_API_URL, async ({ request }) => {
      const account = (await request.json()) as NewAccount;
      requests.push(account);
      if (account.companyName.startsWith("Taken")) {
        const message = "Another account has this company name.";
        return HttpResponse.json({ detail: message, fieldErrors: {} }, { status: 400 });
      }
      saved = { ...saved, account };
      return HttpResponse.json(saved);
    }),
  ];
}

/**
 * The Users page's api, with the signed-in user, one whom they may change, and one whom they may not. An email address
 * that starts with "taken" is refused.
 *
 * @param requests - Collects the users that are saved, for a test.
 */
export function userEditorHandlers(requests: SaveUserRequest[] = []) {
  const details = new Map<number, UserDetail>();
  for (const detail of [userDetail, memberDetail, readOnlyDetail, superuserDetail]) details.set(detail.id, detail);
  return [
    userPermissionMapHandler,
    http.post(FIND_USERS_API_URL, async ({ request }) => {
      const { text } = (await request.json()) as FindUsersRequest;
      const users = [...details.values()].map(({ id, user }) => ({
        id,
        username: user.username,
        email: user.email,
        name: `${user.firstName} ${user.lastName}`.trim(),
      }));
      const words = text.toLowerCase().split(/\s+/);
      return HttpResponse.json({
        users: users.filter((user) => {
          const all = `${user.name} ${user.username} ${user.email}`.toLowerCase();
          return words.every((word) => all.includes(word));
        }),
      });
    }),
    http.get(USER_EDITOR_API_URL, ({ request }) => {
      const { searchParams } = new URL(request.url);
      const detail = details.get(Number(searchParams.get("user") ?? userDetail.id));
      if (!detail) {
        const message = "This user doesn't exist, or isn't in an account that you administer.";
        return HttpResponse.json({ detail: message, fieldErrors: {} }, { status: 404 });
      }
      const number = searchParams.get("account");
      const account = detail.accounts.find(({ accountNumber }) => accountNumber === number) ?? detail.account;
      return HttpResponse.json({ ...detail, account });
    }),
    http.post(USER_EDITOR_API_URL, async ({ request }) => {
      const body = (await request.json()) as SaveUserRequest;
      requests.push(body);
      if (body.user.email.startsWith("taken")) {
        const message = "This email address belongs to another user.";
        return HttpResponse.json({ detail: message, fieldErrors: {} }, { status: 400 });
      }
      const detail = details.get(body.id)!;
      const account = detail.accounts.find(({ accountNumber }) => accountNumber === body.accountNumber) ?? null;
      const saved = { ...detail, account, user: { ...body.user, password: "" } };
      details.set(body.id, saved);
      return HttpResponse.json(saved);
    }),
  ];
}

/**
 * The api of the user's accounts on the Users page, for the superuser of the fixtures. Engines IT can be left, which
 * deletes two Secrets. Analytical Engines can't.
 *
 * @param requests - Collects the requests' bodies, for a test.
 */
export function userAccountsHandlers(requests: ChangeUserAccountRequest[] = []) {
  let accounts = superuserDetail.accounts;
  const find = (number: string | null) => accounts.find(({ accountNumber }) => accountNumber === number);
  function detail(shownNumber: string | null): UserDetail {
    const { accountNumber, name } = find(shownNumber) ?? accounts[0];
    const canRemoveAccounts = accounts.length > 1;
    return { ...superuserDetail, accounts, account: { accountNumber, name }, canRemoveAccounts };
  }
  return [
    administeredAccountsHandler,
    userPermissionMapHandler,
    http.get(USER_EDITOR_API_URL, ({ request }) =>
      HttpResponse.json(detail(new URL(request.url).searchParams.get("account"))),
    ),
    http.get(USER_ACCOUNTS_API_URL, ({ request }) => {
      const isEngines = new URL(request.url).searchParams.get("account") === "3141-5926-5359";
      const leaving: LeavingAccount = isEngines
        ? { refusal: "The user owns resources in this account: LLMHost llama. Delete them first.", owned: [] }
        : { refusal: "", owned: [{ name: "Secrets", count: 2 }] };
      return HttpResponse.json(leaving);
    }),
    http.post(USER_ACCOUNTS_API_URL, async ({ request }) => {
      const body = (await request.json()) as ChangeUserAccountRequest;
      requests.push(body);
      if (body.action === "add" && find(body.accountNumber)) {
        const message = "The user is already in this account.";
        return HttpResponse.json({ detail: message, fieldErrors: {} }, { status: 400 });
      }
      if (body.action === "add") {
        const { accountNumber, name } = administeredAccounts.find((one) => one.accountNumber === body.accountNumber)!;
        accounts = [...accounts, { accountNumber, name, isActive: true }];
      } else {
        accounts = accounts.filter(({ accountNumber }) => accountNumber !== body.accountNumber);
      }
      return HttpResponse.json(detail(body.shownAccountNumber));
    }),
  ];
}
