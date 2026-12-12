/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them to answer its
 * requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type {
  AccountDetailReport,
  AccountSummaryReport,
  AccountUsersReport,
  BudgetHistoryReport,
  ClassProgressReport,
  CredentialsReport,
  ErrorsReport,
  FailedRequest,
  LatencyReport,
  StudentProgressReport,
  UserDetailReport,
} from "../contract.gen";
import { ACCOUNT_REPORTS_URL, BUDGET_HISTORY_URL, CREDENTIALS_URL } from "../lib/api";

import {
  accountChoices,
  makeAccountDetail,
  makeAccountSummary,
  makeBudgetHistory,
  makeClassProgress,
  makeCommandLatency,
  makeCredentials,
  makeErrors,
  makeFailedRequests,
  makeLatency,
  makeStudentProgress,
  makeUserDetail,
  makeUsersReport,
} from "./fixtures";

/** The url of the user list. */
export const USERS_URL = `${ACCOUNT_REPORTS_URL}users/`;

/** The url of the Account filter's suggestions. */
export const CHOICES_URL = `${ACCOUNT_REPORTS_URL}accounts/`;

/** The url pattern of a user's detail. */
export const DETAIL_URL = `${ACCOUNT_REPORTS_URL}user/:userProfileId/`;

/** The url pattern of an account's detail. */
export const ACCOUNT_DETAIL_URL = `${ACCOUNT_REPORTS_URL}account/:accountId/`;

/** The url of the account summary. */
export const SUMMARY_URL = `${ACCOUNT_REPORTS_URL}account-summary/`;

/** The url of a class's progress. */
export const CLASS_PROGRESS_URL = `${ACCOUNT_REPORTS_URL}class-progress/`;

/** The url pattern of a student's progress. */
export const STUDENT_PROGRESS_URL = `${ACCOUNT_REPORTS_URL}student-progress/:userProfileId/`;

/** The url of the latency report. */
export const LATENCY_URL = `${ACCOUNT_REPORTS_URL}latency/`;

/** The url of the errors report. */
export const ERRORS_URL = `${ACCOUNT_REPORTS_URL}errors/`;

/** The url of the failed requests. */
export const FAILED_REQUESTS_URL = `${ACCOUNT_REPORTS_URL}failed-requests/`;

/** Only the bands whose company name contains a filter, ignoring case, as the backend does. */
function filtered(report: AccountUsersReport, account: string | null): AccountUsersReport {
  if (!account) return report;
  const text = account.toLowerCase();
  const accounts = report.accounts.filter((band) => band.companyName.toLowerCase().includes(text));
  const totals = { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0 };
  let users = 0;
  for (const band of accounts) {
    users += band.users.length;
    totals.requests += band.totals.requests;
    totals.promptTokens += band.totals.promptTokens;
    totals.completionTokens += band.totals.completionTokens;
    totals.totalTokens += band.totals.totalTokens;
    totals.cost += band.totals.cost;
  }
  return { ...report, account, accounts, users, totals };
}

/** The user list api, with its Account filter, and the suggestions api. */
export function usersHandlers(report: AccountUsersReport = makeUsersReport()) {
  return [
    http.get(USERS_URL, ({ request }) => {
      const account = new URL(request.url).searchParams.get("account");
      return HttpResponse.json(filtered(report, account));
    }),
    http.get(CHOICES_URL, ({ request }) => {
      const text = new URL(request.url).searchParams.get("q") ?? "";
      const lower = text.toLowerCase();
      const accounts = accountChoices.accounts.filter((choice) => choice.companyName.toLowerCase().includes(lower));
      return HttpResponse.json({ query: text, accounts });
    }),
  ];
}

/** A user's detail api: the detail, whatever the user and range. */
export function detailHandlers(report: UserDetailReport = makeUserDetail()) {
  return [http.get(DETAIL_URL, () => HttpResponse.json(report))];
}

/** The account summary api: the report, with the month asked for. */
export function summaryHandlers(report: AccountSummaryReport = makeAccountSummary()) {
  return [
    http.get(SUMMARY_URL, ({ request }) => {
      const month = new URL(request.url).searchParams.get("month");
      if (!month) return HttpResponse.json(report);
      return HttpResponse.json({ ...report, month, start: `${month}-01` });
    }),
  ];
}

/** An account's detail api: the detail, whatever the account and range. */
export function accountDetailHandlers(report: AccountDetailReport = makeAccountDetail()) {
  return [http.get(ACCOUNT_DETAIL_URL, () => HttpResponse.json(report))];
}

/** The class progress api: the report, of the account and with the choices asked for. */
export function classProgressHandlers(report: ClassProgressReport = makeClassProgress()) {
  return [
    http.get(CLASS_PROGRESS_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const choice = accountChoices.accounts.find((account) => String(account.accountId) === params.get("account"));
      return HttpResponse.json({
        ...report,
        ...choice,
        includeChildren: params.get("includeChildren") === "true",
        includeAdministrators: params.get("includeAdministrators") === "true",
      });
    }),
  ];
}

/** A student's progress api: the report, whatever the student and range. */
export function studentProgressHandlers(report: StudentProgressReport = makeStudentProgress()) {
  return [http.get(STUDENT_PROGRESS_URL, () => HttpResponse.json(report))];
}

/** The budget history api: the report. */
export function budgetHistoryHandlers(report: BudgetHistoryReport = makeBudgetHistory()) {
  return [http.get(BUDGET_HISTORY_URL, () => HttpResponse.json(report))];
}

/** The credentials api: the report. */
export function credentialsHandlers(report: CredentialsReport = makeCredentials()) {
  return [http.get(CREDENTIALS_URL, () => HttpResponse.json(report))];
}

/** The latency api: the report of the prompts, or of the commands, by the periods asked for. */
export function latencyHandlers(prompts: LatencyReport = makeLatency(), commands = makeCommandLatency()) {
  return [
    http.get(LATENCY_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const report = params.get("kind") === "commands" ? commands : prompts;
      return HttpResponse.json({ ...report, granularity: params.get("granularity") ?? "day" });
    }),
  ];
}

/** The requests of a page of the failed ones: fewer than the api's, so that a few examples have two pages. */
const FAILED_PAGE_SIZE = 3;

/** The errors api, and a page of the failed requests, with the reason asked for. A cursor is the next one's index. */
export function errorsHandlers(report: ErrorsReport = makeErrors(), requests: FailedRequest[] = makeFailedRequests()) {
  return [
    http.get(ERRORS_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const kind = params.get("kind") ?? "all";
      return HttpResponse.json({ ...report, kind, granularity: params.get("granularity") ?? "day" });
    }),
    http.get(FAILED_REQUESTS_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const isServer = params.get("group") === "server";
      const found = requests.filter((candidate) => !isServer || candidate.statusCode >= 500);
      const first = Number(params.get("before") ?? 0);
      const next = first + FAILED_PAGE_SIZE;
      return HttpResponse.json({
        scope: report.scope,
        requests: found.slice(first, next),
        nextCursor: next < found.length ? String(next) : null,
      });
    }),
  ];
}

/** Every api refuses or fails. */
export const errorHandlers = [
  http.get(USERS_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(CHOICES_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(DETAIL_URL, () => HttpResponse.json({ error: "User 7 not found." }, { status: 404 })),
  http.get(SUMMARY_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(ACCOUNT_DETAIL_URL, () => HttpResponse.json({ error: "Account 1 not found." }, { status: 404 })),
  http.get(CLASS_PROGRESS_URL, () => HttpResponse.json({ error: "Account 9 not found." }, { status: 404 })),
  http.get(STUDENT_PROGRESS_URL, () => HttpResponse.json({ error: "User 7 not found." }, { status: 404 })),
  http.get(BUDGET_HISTORY_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(CREDENTIALS_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(LATENCY_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(ERRORS_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(FAILED_REQUESTS_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
];

/** Every api, answered. */
export function handlers() {
  return [
    ...usersHandlers(),
    ...detailHandlers(),
    ...summaryHandlers(),
    ...accountDetailHandlers(),
    ...classProgressHandlers(),
    ...studentProgressHandlers(),
    ...budgetHistoryHandlers(),
    ...credentialsHandlers(),
    ...latencyHandlers(),
    ...errorsHandlers(),
  ];
}
