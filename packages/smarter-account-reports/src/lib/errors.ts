/**
 * The tables, chart metrics and names of the Errors report, built from the api's answers with @smarter/common/reports'
 * cells, so that they foot, print and download as every other report's do.
 *
 * A breakdown has only the rows with an error, so its errors add up to the report's, and its requests don't: the totals
 * row has those of all of the requests, and their error rate.
 */
import { gettext, interpolate, ngettext } from "@smarter/common";
import {
  blankCell,
  datedPeriods,
  integerCell,
  nameCell,
  percentCell,
  periodRows,
  totalsRow,
  whenCell,
  type Granularity,
  type MetricOption,
  type ReportCell,
  type ReportColumn,
  type ReportTable,
} from "@smarter/common/reports";

import type { Choice } from "../components/ChoiceMenu";
import type { ErrorCommand, ErrorCounts, ErrorsReport, FailedRequest, FailedRequestsQuery } from "../contract.gen";
import { commandName, latencyResourceName } from "./latency";

/** The requests that the report covers. */
export type ErrorsKind = ErrorsReport["kind"];

/** Why a request failed, by its HTTP status. */
export type ErrorGroup = NonNullable<FailedRequestsQuery["group"]>;

/** Opens a user's detail. */
export type SelectUser = (userProfileId: number) => void;

/** The requests that the report may cover, in the menu's order. */
export function errorsKinds(): Choice<ErrorsKind>[] {
  return [
    { value: "all", label: gettext("All requests") },
    { value: "prompts", label: gettext("Prompts") },
    { value: "commands", label: gettext("Commands") },
  ];
}

/** The reasons, named. */
export function errorGroupNames(): Record<ErrorGroup, string> {
  return {
    sign_in: gettext("Sign-in"),
    limits: gettext("Limits"),
    rejected: gettext("Rejected"),
    server: gettext("Server"),
  };
}

/** The reasons that the list of the failed requests may be narrowed to, in the menu's order. */
export function errorGroupChoices(): Choice<ErrorGroup | "all">[] {
  const names = errorGroupNames();
  return [
    { value: "all", label: gettext("All errors") },
    { value: "sign_in", label: names.sign_in },
    { value: "limits", label: names.limits },
    { value: "rejected", label: names.rejected },
    { value: "server", label: names.server },
  ];
}

/** The share of some requests that failed, or null without a request. */
export function errorRate(counts: ErrorCounts): number | null {
  if (counts.requests === 0) return null;
  return counts.errors / counts.requests;
}

/** The metrics of the report's chart. */
export type ErrorMetric = "errors" | "errorRate" | "signIn" | "limits" | "rejected" | "server" | "requests";

/** The metrics of the report's chart, the first shown at first. */
export function errorMetrics(): MetricOption<ErrorMetric>[] {
  const names = errorGroupNames();
  return [
    { value: "errors", label: gettext("Errors") },
    { value: "errorRate", label: gettext("Error rate") },
    { value: "signIn", label: names.sign_in },
    { value: "limits", label: names.limits },
    { value: "rejected", label: names.rejected },
    { value: "server", label: names.server },
    { value: "requests", label: gettext("Requests") },
  ];
}

/** The report's periods, each with its last day and its error rate, as the chart draws them. */
export function errorPeriods(report: ErrorsReport) {
  const periods = report.periods.map((period) => ({ ...period, errorRate: errorRate(period) }));
  return datedPeriods(periods, report.granularity);
}

/** The columns of a set of requests' errors. A breakdown's requests don't add up to the report's. */
function countColumns(hasEveryRequest: boolean): ReportColumn[] {
  const names = errorGroupNames();
  return [
    { header: gettext("Errors"), csvHeader: "errors", numeric: true },
    { header: names.sign_in, csvHeader: "sign_in", numeric: true },
    { header: names.limits, csvHeader: "limits", numeric: true },
    { header: names.rejected, csvHeader: "rejected", numeric: true },
    { header: names.server, csvHeader: "server", numeric: true },
    { header: gettext("All requests"), csvHeader: "requests", numeric: true, summable: hasEveryRequest },
    { header: gettext("Error rate"), csvHeader: "error_rate", numeric: true, summable: false },
  ];
}

/** A set of requests' cells, in the errors' columns. */
function countCells(counts: ErrorCounts): ReportCell[] {
  return [
    integerCell(counts.errors),
    integerCell(counts.signIn),
    integerCell(counts.limits),
    integerCell(counts.rejected),
    integerCell(counts.server),
    integerCell(counts.requests),
    percentCell(errorRate(counts)),
  ];
}

/** What a table says when no request of the range failed. */
function noErrors(): string {
  return gettext("No errors in this range.");
}

/** The errors by day, week, month or year, with the range's totals. */
export function errorPeriodsTable(report: ErrorsReport): ReportTable {
  const { granularity } = report;
  const titles: Record<Granularity, string> = {
    day: gettext("Errors by day"),
    week: gettext("Errors by week"),
    month: gettext("Errors by month"),
    year: gettext("Errors by year"),
  };
  return {
    title: titles[granularity],
    csvName: `errors-by-${granularity}`,
    columns: [{ header: gettext("Period"), csvHeader: "period_start" }, ...countColumns(true)],
    rows: periodRows(datedPeriods(report.periods, granularity), granularity, countCells),
    totals: totalsRow(countCells(report.totals)),
    empty: gettext("No days in this range."),
  };
}

/** A command's errors by HTTP status, the most first, e.g. "500 (29), 404 (3)". */
export function statusesText(row: ErrorCommand): string {
  const texts = row.statuses.map((status) =>
    interpolate(gettext("%(status)s (%(count)s)"), { status: status.statusCode, count: status.errors }),
  );
  return texts.join(", ");
}

/** The errors of each command, the most first. */
export function errorCommandsTable(report: ErrorsReport): ReportTable {
  return {
    title: gettext("Errors by command"),
    csvName: "errors-by-command",
    columns: [
      { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("Kind"), csvHeader: "kind" },
      { header: gettext("HTTP statuses"), csvHeader: "statuses" },
      ...countColumns(false),
    ],
    rows: report.commands.map((row) => [
      nameCell(commandName(row.command)),
      nameCell(row.thing),
      nameCell(statusesText(row)),
      ...countCells(row),
    ]),
    totals: totalsRow([blankCell(), blankCell(), ...countCells(report.totals)]),
    empty: noErrors(),
  };
}

/** Who sent a request, which opens their detail with onSelectUser, or what stands in for nobody. */
function userCell(userProfileId: number | null, username: string, onSelectUser?: SelectUser): ReportCell {
  if (userProfileId === null) return nameCell(gettext("Not signed in or unknown"));
  if (!onSelectUser) return nameCell(username);
  return { ...nameCell(username), onSelect: () => onSelectUser(userProfileId) };
}

/** The errors of each user, the most first. */
export function errorUsersTable(report: ErrorsReport, onSelectUser?: SelectUser): ReportTable {
  return {
    title: gettext("Errors by user"),
    csvName: "errors-by-user",
    columns: [{ header: gettext("User"), csvHeader: "username" }, ...countColumns(false)],
    rows: report.users.map((row) => [userCell(row.userProfileId, row.username, onSelectUser), ...countCells(row)]),
    totals: totalsRow(countCells(report.totals)),
    empty: noErrors(),
  };
}

/** The errors of each account, the most first. */
export function errorAccountsTable(report: ErrorsReport): ReportTable {
  return {
    title: gettext("Errors by account"),
    csvName: "errors-by-account",
    columns: [
      { header: gettext("Account"), csvHeader: "company_name" },
      { header: gettext("Account number"), csvHeader: "account_number" },
      { header: gettext("Users affected"), csvHeader: "users", numeric: true, summable: false },
      ...countColumns(false),
    ],
    rows: report.accounts.map((row) => [
      nameCell(row.accountId === null ? gettext("Not signed in or unknown") : row.companyName),
      nameCell(row.accountNumber),
      integerCell(row.users),
      ...countCells(row),
    ]),
    totals: totalsRow([blankCell(), blankCell(), ...countCells(report.totals)]),
    empty: noErrors(),
  };
}

/** The failed requests that are loaded, the newest first, with why each failed. The totals row counts them. */
export function failedRequestsTable(requests: FailedRequest[], onSelectUser?: SelectUser): ReportTable {
  const count = requests.length;
  const countText = interpolate(ngettext("%(count)s request", "%(count)s requests", count), { count });
  return {
    title: gettext("Latest errors"),
    csvName: "failed-requests",
    columns: [
      { header: gettext("When"), csvHeader: "created_at" },
      { header: gettext("User"), csvHeader: "username" },
      { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("Kind"), csvHeader: "kind" },
      { header: gettext("Resource"), csvHeader: "resource" },
      { header: gettext("Status"), csvHeader: "status_code" },
      { header: gettext("Error"), csvHeader: "error_class" },
      { header: gettext("Message"), csvHeader: "message", wraps: true },
      { header: gettext("Journal key"), csvHeader: "journal_key" },
    ],
    rows: requests.map((request) => [
      whenCell(request.createdAt),
      userCell(request.userProfileId, request.username, onSelectUser),
      nameCell(commandName(request.command)),
      nameCell(request.thing),
      nameCell(latencyResourceName(request.resourceKind, request.resourceName)),
      { text: String(request.statusCode), csv: request.statusCode },
      { text: request.errorClass || "—", csv: request.errorClass },
      { text: request.message || "—", csv: request.message },
      // enough to find the entry in the journal; the CSV has the whole key.
      { text: `${request.key.slice(0, 8)}…`, csv: request.key },
    ]),
    totals: totalsRow([{ text: countText, csv: count }, ...Array.from({ length: 7 }, blankCell)]),
    empty: noErrors(),
  };
}
