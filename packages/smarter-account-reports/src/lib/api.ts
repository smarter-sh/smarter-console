/**
 * The account reports api: smarter.apps.account.api.web.reports in the Smarter backend. Its answers are the
 * contract's types (src/contract.gen.ts).
 *
 * - GET /api/web/account/reports/users/: the user list, banded by account, with the query string's account (a part
 *   of a company name, ignoring case).
 * - GET /api/web/account/reports/accounts/: the accounts that the Account filter suggests, with q, the text typed so
 *   far.
 * - GET /api/web/account/reports/user/<user profile id>/: a user's detail, with start and end (YYYY-MM-DD). By
 *   default, it covers the last 12 months, up to today.
 * - GET /api/web/account/reports/account-summary/: the account summary, one row per account, with month (YYYY-MM,
 *   this month by default) and account.
 * - GET /api/web/account/reports/account/<account id>/: an account's detail, with start and end (YYYY-MM-DD), the
 *   last 12 months by default.
 *
 * Whom a user sees is the backend's decision: a superuser everyone, an account's administrator their account's
 * users, anyone else only themselves, and no account in the account summary or an account's detail.
 */
import { getDjangoUrl, type SessionContext } from "@smarter/common";

import type {
  AccountChoices,
  AccountDetailQuery,
  AccountDetailReport,
  AccountSummaryQuery,
  AccountSummaryReport,
  AccountUsersReport,
  UserDetailQuery,
  UserDetailReport,
} from "../contract.gen";

/** The reports' url, under which users/, accounts/ and user/<id>/ are. */
export const ACCOUNT_REPORTS_URL = "/api/web/account/reports/";

/** The first key of every user list query. */
export const ACCOUNT_USERS_QUERY_KEY = "smarter-account-users";

/** The first key of every account choices query. */
export const ACCOUNT_CHOICES_QUERY_KEY = "smarter-account-choices";

/** The first key of every account summary query. */
export const ACCOUNT_SUMMARY_QUERY_KEY = "smarter-account-summary";

/** The first key of every account detail query. */
export const ACCOUNT_DETAIL_QUERY_KEY = "smarter-account-detail";

/** The first key of every user detail query. */
export const USER_DETAIL_QUERY_KEY = "smarter-user-detail";

/** How long the Account filter waits after a keystroke before it asks for suggestions and filters, in ms. */
export const FILTER_DELAY_MS = 300;

/** A url with its query string, or without one if it has no parameters. */
function withQuery(url: string, params: URLSearchParams): string {
  const search = params.toString();
  if (!search) return url;
  return `${url}?${search}`;
}

/** The url of the user list, with its Account filter. */
export function usersUrl(account: string): string {
  const params = new URLSearchParams();
  const text = account.trim();
  if (text) params.set("account", text);
  return withQuery(`${ACCOUNT_REPORTS_URL}users/`, params);
}

/** The url of the accounts that the Account filter suggests for some text. */
export function choicesUrl(text: string): string {
  const params = new URLSearchParams();
  const trimmed = text.trim();
  if (trimmed) params.set("q", trimmed);
  return withQuery(`${ACCOUNT_REPORTS_URL}accounts/`, params);
}

/** The url of a user's detail, with its range. */
export function detailUrl(userProfileId: number, query: UserDetailQuery): string {
  const params = new URLSearchParams();
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return withQuery(`${ACCOUNT_REPORTS_URL}user/${userProfileId}/`, params);
}

/** The url of an account's detail, with its range. */
export function accountDetailUrl(accountId: number, query: AccountDetailQuery): string {
  const params = new URLSearchParams();
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return withQuery(`${ACCOUNT_REPORTS_URL}account/${accountId}/`, params);
}

/** The url of the account summary, with its month and Account filter. */
export function summaryUrl(query: AccountSummaryQuery): string {
  const params = new URLSearchParams();
  if (query.month) params.set("month", query.month);
  const account = query.account?.trim();
  if (account) params.set("account", account);
  return withQuery(`${ACCOUNT_REPORTS_URL}account-summary/`, params);
}

/**
 * Fetches one of the reports.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param url - The report's url, with its query.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The report.
 * @throws Error - With the server's message, or the status of a failed response.
 */
async function fetchReport<R>(sessionContext: SessionContext, url: string, signal?: AbortSignal): Promise<R> {
  const response = await getDjangoUrl(sessionContext, url, signal);
  const body = (await response.json().catch(() => null)) as (R & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error || `${response.status} ${response.statusText}`);
  }
  return body;
}

/** Fetches the user list. See fetchReport. */
export function fetchUsers(
  sessionContext: SessionContext,
  account: string,
  signal?: AbortSignal,
): Promise<AccountUsersReport> {
  return fetchReport(sessionContext, usersUrl(account), signal);
}

/** Fetches the accounts that the Account filter suggests. See fetchReport. */
export function fetchAccountChoices(
  sessionContext: SessionContext,
  text: string,
  signal?: AbortSignal,
): Promise<AccountChoices> {
  return fetchReport(sessionContext, choicesUrl(text), signal);
}

/** Fetches a user's detail. See fetchReport. */
export function fetchUserDetail(
  sessionContext: SessionContext,
  userProfileId: number,
  query: UserDetailQuery,
  signal?: AbortSignal,
): Promise<UserDetailReport> {
  return fetchReport(sessionContext, detailUrl(userProfileId, query), signal);
}

/** Fetches the account summary. See fetchReport. */
export function fetchAccountSummary(
  sessionContext: SessionContext,
  query: AccountSummaryQuery,
  signal?: AbortSignal,
): Promise<AccountSummaryReport> {
  return fetchReport(sessionContext, summaryUrl(query), signal);
}

/** Fetches an account's detail. See fetchReport. */
export function fetchAccountDetail(
  sessionContext: SessionContext,
  accountId: number,
  query: AccountDetailQuery,
  signal?: AbortSignal,
): Promise<AccountDetailReport> {
  return fetchReport(sessionContext, accountDetailUrl(accountId, query), signal);
}
