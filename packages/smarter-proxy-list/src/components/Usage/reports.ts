/**
 * The reports of a Proxy's Reports tab: what each one shows of a usage report (see ./api), as tables that the tab
 * renders, prints, and downloads as CSV. They are built from @smarter/common/reports, which draws the tab.
 *
 * - period: the usage per day, week, month or year, with the range's totals.
 * - apiKey, user, account, model: the usage per Smarter API key, user, account or LLM model over the range. Only an
 *   account's admins see other users' requests, and only a superuser other accounts'.
 * - top10: the ten users, API keys, accounts, models and days that rank first by cost, tokens, requests or errors.
 * - errors: the requests that failed, per period, HTTP status, API key and user.
 */
import { gettext, interpolate } from "@smarter/common";
import {
  accountName,
  apiKeyName,
  breakdownTable,
  costCell,
  dayRows,
  findReport,
  integerCell,
  metricName,
  modelName,
  nameCell,
  periodRows,
  topTable,
  totalsRow,
  userName,
  type NamedUsage,
  type ReportCell,
  type ReportColumn,
  type ReportDefinition,
  type ReportTable,
  type UsageColumns,
  type UsageScope,
} from "@smarter/common/reports";

import type { ProxyUsageReport, ProxyUsageTotals } from "../../contract.gen";

import { formatErrorRate, METRICS, type Metric } from "./format";

/** A report of the menu. */
export type ReportKind = "period" | "apiKey" | "user" | "account" | "model" | "top10" | "errors";

/** Whose requests a report needs the user to see: other users' (an account's admins), other accounts' (a superuser). */
export type ReportRequirement = "otherUsers" | "otherAccounts" | null;

/** A report of a Proxy's tab: its definition, and whose requests it needs the user to see. */
export interface ProxyReportDefinition extends ReportDefinition<ReportKind> {
  requires: ReportRequirement;
}

/** Why a user of a report's scope may not run a report, or null if they may. */
export function whyNot(definition: ProxyReportDefinition, scope: UsageScope): string | null {
  if (definition.requires === "otherAccounts" && scope !== "all") {
    return gettext("Only a superuser sees other accounts' requests.");
  }
  if (definition.requires === "otherUsers" && scope === "own") {
    return gettext("Only an account's admins see other users' requests.");
  }
  return null;
}

/** The reports, in the menu's order. */
export const REPORTS: ProxyReportDefinition[] = [
  {
    kind: "period",
    name: gettext("Usage by period"),
    description: gettext("Requests, tokens and cost per day, week, month or year, with the range's totals."),
    takesGranularity: true,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
    requires: null,
  },
  {
    kind: "top10",
    name: gettext("Top 10"),
    description: gettext(
      "The ten users, API keys, accounts, models and days that rank first by cost, tokens, requests or errors.",
    ),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: true,
    takesRanking: true,
    requires: null,
  },
  {
    kind: "apiKey",
    name: gettext("Usage by API key"),
    description: gettext("Requests, tokens and cost per Smarter API key over the range."),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: false,
    takesRanking: false,
    requires: null,
  },
  {
    kind: "user",
    name: gettext("Usage by user"),
    description: gettext("Requests, tokens and cost per user over the range."),
    takesGranularity: false,
    takesUser: false,
    takesApiKey: true,
    takesRanking: false,
    requires: "otherUsers",
  },
  {
    kind: "account",
    name: gettext("Usage by account"),
    description: gettext("Requests, tokens and cost per account over the range."),
    takesGranularity: false,
    takesUser: false,
    takesApiKey: true,
    takesRanking: false,
    requires: "otherAccounts",
  },
  {
    kind: "model",
    name: gettext("Usage by model"),
    description: gettext("Requests, tokens and cost per LLM model over the range."),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
    requires: null,
  },
  {
    kind: "errors",
    name: gettext("Errors"),
    description: gettext("The requests that failed, and the error rate, per period, HTTP status, API key and user."),
    takesGranularity: true,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
    requires: null,
  },
];

/** The definition of a report. */
export function reportDefinition(kind: ReportKind): ProxyReportDefinition {
  return findReport(REPORTS, kind);
}

/** An error rate as a cell: a fraction in the CSV, e.g. 0.025. */
function errorRateCell(totals: Pick<ProxyUsageTotals, "requests" | "errors">): ReportCell {
  let fraction: number | string = "";
  if (totals.requests) fraction = Number((totals.errors / totals.requests).toFixed(4));
  return { text: formatErrorRate(totals), csv: fraction };
}

const USAGE: UsageColumns<ProxyUsageTotals> = {
  columns: [
    { header: gettext("Requests"), csvHeader: "requests", numeric: true },
    { header: gettext("Errors"), csvHeader: "errors", numeric: true },
    { header: gettext("Error rate"), csvHeader: "error_rate", numeric: true },
    { header: gettext("Prompt tokens"), csvHeader: "prompt_tokens", numeric: true },
    { header: gettext("Completion tokens"), csvHeader: "completion_tokens", numeric: true },
    { header: gettext("Total tokens"), csvHeader: "total_tokens", numeric: true },
    { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
  ],
  cells: (usage) => [
    integerCell(usage.requests),
    integerCell(usage.errors),
    errorRateCell(usage),
    integerCell(usage.promptTokens),
    integerCell(usage.completionTokens),
    integerCell(usage.totalTokens),
    costCell(usage.cost),
  ],
};

/**
 * The usage of the breakdown by model, whose requests are its calls, the guardrails' included, not the range's
 * requests: its tokens and cost foot to the range's; its requests and errors don't, so their totals are the range's.
 */
const MODEL_USAGE: UsageColumns<ProxyUsageTotals> = {
  columns: USAGE.columns.map((column) =>
    column.csvHeader === "requests" || column.csvHeader === "errors" ? { ...column, summable: false } : column,
  ),
  cells: USAGE.cells,
};

const ERROR_COLUMNS: ReportColumn[] = [
  { header: gettext("Requests"), csvHeader: "requests", numeric: true },
  { header: gettext("Errors"), csvHeader: "errors", numeric: true },
  { header: gettext("Error rate"), csvHeader: "error_rate", numeric: true },
];

/** The error columns' cells of a set of requests. */
function errorCells(usage: Pick<ProxyUsageTotals, "requests" | "errors">): ReportCell[] {
  return [integerCell(usage.requests), integerCell(usage.errors), errorRateCell(usage)];
}

function apiKeyRows(report: ProxyUsageReport): NamedUsage<ProxyUsageTotals>[] {
  return report.apiKeys.map((apiKey) => ({ name: apiKeyName(apiKey.keyId, apiKey.name), usage: apiKey }));
}

function userRows(report: ProxyUsageReport): NamedUsage<ProxyUsageTotals>[] {
  return report.users.map((user) => ({ name: userName(user.username), usage: user }));
}

function accountRows(report: ProxyUsageReport): NamedUsage<ProxyUsageTotals>[] {
  return report.accounts.map((account) => ({ name: accountName(account.name, account.accountNumber), usage: account }));
}

function modelRows(report: ProxyUsageReport): NamedUsage<ProxyUsageTotals>[] {
  return report.models.map((model) => ({ name: modelName(model.model), usage: model }));
}

const NO_REQUESTS = gettext("No requests in this range.");

function periodTable(report: ProxyUsageReport): ReportTable {
  return {
    title: gettext("Usage by period"),
    csvName: `usage-by-${report.granularity}`,
    columns: [{ header: gettext("Period"), csvHeader: "period_start" }, ...USAGE.columns],
    rows: periodRows(report.periods, report.granularity, USAGE.cells),
    totals: totalsRow(USAGE.cells(report.totals)),
    empty: NO_REQUESTS,
  };
}

/**
 * An errors table of a breakdown: the rows with errors, most errors first. Their errors foot to the range's; their
 * requests, of the failing rows only, are added up.
 */
function errorBreakdownTable(
  title: string,
  csvName: string,
  header: string,
  rows: NamedUsage<ProxyUsageTotals>[],
  totalErrors: number,
): ReportTable {
  const failing = rows.filter((row) => row.usage.errors > 0);
  failing.sort((a, b) => b.usage.errors - a.usage.errors);
  const table: ReportTable = {
    title,
    csvName,
    columns: [{ header, csvHeader: "name" }, ...ERROR_COLUMNS],
    rows: [],
    totals: totalsRow([nameCell(""), integerCell(totalErrors), nameCell("")]),
    empty: gettext("No errors in this range."),
  };
  for (const row of failing) {
    table.rows.push([nameCell(row.name), ...errorCells(row.usage)]);
  }
  return table;
}

/** The failed requests of each HTTP status, the most frequent first. */
function statusTable(report: ProxyUsageReport): ReportTable {
  const table: ReportTable = {
    title: gettext("Errors by status"),
    csvName: "errors-by-status",
    columns: [
      { header: gettext("Status"), csvHeader: "status" },
      { header: gettext("Errors"), csvHeader: "errors", numeric: true },
    ],
    rows: [],
    totals: totalsRow([integerCell(report.totals.errors)]),
    empty: gettext("No errors in this range."),
  };
  for (const status of report.statuses) {
    table.rows.push([{ text: String(status.status), csv: status.status }, integerCell(status.requests)]);
  }
  return table;
}

function errorTables(report: ProxyUsageReport): ReportTable[] {
  const tables: ReportTable[] = [
    {
      title: gettext("Errors by period"),
      csvName: `errors-by-${report.granularity}`,
      columns: [{ header: gettext("Period"), csvHeader: "period_start" }, ...ERROR_COLUMNS],
      rows: periodRows(report.periods, report.granularity, errorCells),
      totals: totalsRow(errorCells(report.totals)),
      empty: NO_REQUESTS,
    },
    statusTable(report),
    errorBreakdownTable(
      gettext("Errors by API key"),
      "errors-by-api-key",
      gettext("API key"),
      apiKeyRows(report),
      report.totals.errors,
    ),
  ];
  if (report.scope !== "own") {
    tables.push(
      errorBreakdownTable(
        gettext("Errors by user"),
        "errors-by-user",
        gettext("User"),
        userRows(report),
        report.totals.errors,
      ),
    );
  }
  return tables;
}

/** The Top 10 tables: users and accounts only for those who see them. */
function topTables(report: ProxyUsageReport, rankBy: Metric): ReportTable[] {
  const label = metricName(METRICS, rankBy);
  const by = label.toLowerCase();
  const top = (title: string, csvName: string, header: string, rows: NamedUsage<ProxyUsageTotals>[]) =>
    topTable(interpolate(title, { metric: by }), csvName, header, rows, rankBy, label, USAGE);
  const tables: ReportTable[] = [];
  if (report.scope !== "own") {
    tables.push(top(gettext("Top 10 users by %(metric)s"), "top-users", gettext("User"), userRows(report)));
  }
  tables.push(top(gettext("Top 10 API keys by %(metric)s"), "top-api-keys", gettext("API key"), apiKeyRows(report)));
  if (report.scope === "all") {
    tables.push(top(gettext("Top 10 accounts by %(metric)s"), "top-accounts", gettext("Account"), accountRows(report)));
  }
  tables.push(
    top(gettext("Top 10 models by %(metric)s"), "top-models", gettext("Model"), modelRows(report)),
    top(gettext("Top 10 days by %(metric)s"), "top-days", gettext("Day"), dayRows(report.periods, report.granularity)),
  );
  return tables;
}

/** The breakdown reports: their title, CSV name, name column, and rows. */
const BREAKDOWNS: Partial<
  Record<ReportKind, [string, string, string, (report: ProxyUsageReport) => NamedUsage<ProxyUsageTotals>[]]>
> = {
  apiKey: [gettext("Usage by API key"), "usage-by-api-key", gettext("API key"), apiKeyRows],
  user: [gettext("Usage by user"), "usage-by-user", gettext("User"), userRows],
  account: [gettext("Usage by account"), "usage-by-account", gettext("Account"), accountRows],
  model: [gettext("Usage by model"), "usage-by-model", gettext("Model"), modelRows],
};

/**
 * The tables of a report.
 *
 * @param kind - The report.
 * @param report - The usage api's report of its query.
 * @param rankBy - The metric that the Top 10 ranks by.
 * @returns The tables, in the order the tab shows them.
 */
export function reportTables(kind: ReportKind, report: ProxyUsageReport, rankBy: Metric = "cost"): ReportTable[] {
  if (kind === "period") return [periodTable(report)];
  if (kind === "top10") return topTables(report, rankBy);
  if (kind === "errors") return errorTables(report);
  const breakdown = BREAKDOWNS[kind];
  if (!breakdown) throw new Error(`Unknown report: ${kind}`);
  const [title, csvName, header, rowsOf] = breakdown;
  const usage = kind === "model" ? MODEL_USAGE : USAGE;
  return [breakdownTable(title, csvName, header, rowsOf(report), report.totals, usage, NO_REQUESTS)];
}
