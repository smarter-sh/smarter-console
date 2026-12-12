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
 * - GET /api/web/account/reports/class-progress/: an account as a class, one row per student, with account (its id, the
 *   user's own by default), includeChildren, includeAdministrators, granularity (day or week), start and end. By
 *   default, it covers the last 30 days, or 12 weeks.
 * - GET /api/web/account/reports/student-progress/<user profile id>/: one student's progress, with granularity, start
 *   and end.
 * - GET /api/web/account/reports/budget-history/: every budget that is attached to a resource that the user may see, with
 *   the spending of its last billing periods.
 * - GET /api/web/account/reports/credentials/: the Secrets and Smarter API keys of the users whom the user may see,
 *   without their values.
 * - GET /api/web/account/reports/latency/: how long requests took, with kind (prompts, the default, or commands),
 *   granularity, start and end. By default, it covers the last 30 days, 12 weeks or 12 months.
 * - GET /api/web/account/reports/errors/: the requests that failed, counted, with kind (all, the default, prompts or
 *   commands), granularity, start and end, as the latency's.
 * - GET /api/web/account/reports/failed-requests/: a page of those requests, the newest first, with kind, group (the
 *   reason), start, end, and before (the previous page's nextCursor).
 *
 * Whom a user sees is the backend's decision: a superuser everyone, an account's administrator their account's
 * users, anyone else only themselves, and no account in the account summary or an account's detail.
 */
import type { SessionContext } from "@smarter/common";
import { fetchReport, withQuery } from "@smarter/common/reports";

import type {
  AccountChoices,
  AccountDetailQuery,
  AccountDetailReport,
  AccountSummaryQuery,
  AccountSummaryReport,
  AccountUsersReport,
  BudgetHistoryReport,
  ClassProgressQuery,
  ClassProgressReport,
  CredentialsReport,
  ErrorsQuery,
  ErrorsReport,
  FailedRequestsPage,
  FailedRequestsQuery,
  LatencyQuery,
  LatencyReport,
  StudentProgressQuery,
  StudentProgressReport,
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

/** The first key of every class progress query. */
export const CLASS_PROGRESS_QUERY_KEY = "smarter-class-progress";

/** The first key of every student progress query. */
export const STUDENT_PROGRESS_QUERY_KEY = "smarter-student-progress";

/** The first key of the budget history's query. */
export const BUDGET_HISTORY_QUERY_KEY = "smarter-budget-history";

/** The first key of the credentials' query. */
export const CREDENTIALS_QUERY_KEY = "smarter-credentials";

/** The first key of every latency query. */
export const LATENCY_QUERY_KEY = "smarter-latency";

/** The first key of every errors query. */
export const ERRORS_QUERY_KEY = "smarter-errors";

/** The first key of every query of the failed requests. */
export const FAILED_REQUESTS_QUERY_KEY = "smarter-failed-requests";

/** The url of the budget history. */
export const BUDGET_HISTORY_URL = `${ACCOUNT_REPORTS_URL}budget-history/`;

/** The url of the credentials. */
export const CREDENTIALS_URL = `${ACCOUNT_REPORTS_URL}credentials/`;

/** What a class's and a student's progress share: the range, its periods, and whether administrators are listed. */
export interface ProgressQuery {
  granularity: "day" | "week";
  start: string | null;
  end: string | null;
  includeAdministrators: boolean;
}

/** How long the Account filter waits after a keystroke before it asks for suggestions and filters, in ms. */
export const FILTER_DELAY_MS = 300;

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

/** The parameters that a class's and a student's progress share. The defaults are left out. */
function progressParams(query: StudentProgressQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.granularity === "week") params.set("granularity", "week");
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return params;
}

/** The url of a class's progress. */
export function classProgressUrl(query: ClassProgressQuery): string {
  const params = progressParams(query);
  if (query.account) params.set("account", String(query.account));
  if (query.includeChildren) params.set("includeChildren", "true");
  if (query.includeAdministrators) params.set("includeAdministrators", "true");
  return withQuery(`${ACCOUNT_REPORTS_URL}class-progress/`, params);
}

/** The url of a student's progress. */
export function studentProgressUrl(userProfileId: number, query: StudentProgressQuery): string {
  return withQuery(`${ACCOUNT_REPORTS_URL}student-progress/${userProfileId}/`, progressParams(query));
}

/** The url of the latency report. The defaults are left out. */
export function latencyUrl(query: LatencyQuery): string {
  const params = new URLSearchParams();
  if (query.kind === "commands") params.set("kind", query.kind);
  if (query.granularity && query.granularity !== "day") params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return withQuery(`${ACCOUNT_REPORTS_URL}latency/`, params);
}

/** The url of the errors report. The defaults are left out. */
export function errorsUrl(query: ErrorsQuery): string {
  const params = new URLSearchParams();
  if (query.kind && query.kind !== "all") params.set("kind", query.kind);
  if (query.granularity && query.granularity !== "day") params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return withQuery(`${ACCOUNT_REPORTS_URL}errors/`, params);
}

/** The url of a page of the failed requests: the page before query.before, or the newest. */
export function failedRequestsUrl(query: FailedRequestsQuery): string {
  const params = new URLSearchParams();
  if (query.kind && query.kind !== "all") params.set("kind", query.kind);
  if (query.group) params.set("group", query.group);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  if (query.before) params.set("before", query.before);
  return withQuery(`${ACCOUNT_REPORTS_URL}failed-requests/`, params);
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

/** Fetches a class's progress. See fetchReport. */
export function fetchClassProgress(
  sessionContext: SessionContext,
  query: ClassProgressQuery,
  signal?: AbortSignal,
): Promise<ClassProgressReport> {
  return fetchReport(sessionContext, classProgressUrl(query), signal);
}

/** Fetches a student's progress. See fetchReport. */
export function fetchStudentProgress(
  sessionContext: SessionContext,
  userProfileId: number,
  query: StudentProgressQuery,
  signal?: AbortSignal,
): Promise<StudentProgressReport> {
  return fetchReport(sessionContext, studentProgressUrl(userProfileId, query), signal);
}

/** Fetches the budget history. See fetchReport. */
export function fetchBudgetHistory(sessionContext: SessionContext, signal?: AbortSignal): Promise<BudgetHistoryReport> {
  return fetchReport(sessionContext, BUDGET_HISTORY_URL, signal);
}

/** Fetches the credentials. See fetchReport. */
export function fetchCredentials(sessionContext: SessionContext, signal?: AbortSignal): Promise<CredentialsReport> {
  return fetchReport(sessionContext, CREDENTIALS_URL, signal);
}

/** Fetches the latency report. See fetchReport. */
export function fetchLatency(
  sessionContext: SessionContext,
  query: LatencyQuery,
  signal?: AbortSignal,
): Promise<LatencyReport> {
  return fetchReport(sessionContext, latencyUrl(query), signal);
}

/** Fetches the errors report. See fetchReport. */
export function fetchErrors(
  sessionContext: SessionContext,
  query: ErrorsQuery,
  signal?: AbortSignal,
): Promise<ErrorsReport> {
  return fetchReport(sessionContext, errorsUrl(query), signal);
}

/** Fetches a page of the failed requests. See fetchReport. */
export function fetchFailedRequests(
  sessionContext: SessionContext,
  query: FailedRequestsQuery,
  signal?: AbortSignal,
): Promise<FailedRequestsPage> {
  return fetchReport(sessionContext, failedRequestsUrl(query), signal);
}
