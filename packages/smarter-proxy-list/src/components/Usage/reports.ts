/**
 * The reports of a Proxy's Reports tab: what each one shows of a usage report (see ./api), as tables that the tab
 * renders, prints, and downloads as CSV.
 *
 * - period: the usage per day, week, month or year, with the range's totals.
 * - apiKey, user, account, model, path: the usage per Smarter API key, user, account, LLM model or path of the
 *   provider's api, over the range. Only an account's admins see other users' requests, and only a superuser other
 *   accounts'.
 * - top10: the ten users, API keys, accounts, models, paths and days that rank first by cost, tokens, requests or
 *   errors. A Proxy has one Provider, so there is no ranking of providers: models rank instead.
 * - errors: the requests that failed, per period, HTTP status, API key and user.
 */
import { formatCost, gettext, interpolate } from "@smarter/common";

import type { ProxyUsageQuery, ProxyUsageReport, ProxyUsageTotals } from "../../contract.gen";

import { csvField, formatErrorRate, formatInteger, METRICS, periodName, type Granularity, type Metric } from "./format";

/** A report of the menu. */
export type ReportKind = "period" | "apiKey" | "user" | "account" | "model" | "path" | "top10" | "errors";

/** Whose requests a report needs the user to see: other users' (an account's admins), other accounts' (a superuser). */
export type ReportRequirement = "otherUsers" | "otherAccounts" | null;

/** The number of rows of each table of the Top 10 report. */
export const TOP_COUNT = 10;

/** A report's name, what it shows, and which parameters it takes besides its range. */
export interface ReportDefinition {
  kind: ReportKind;
  name: string;
  description: string;
  /** Whether it is per period, and so takes a granularity. */
  takesGranularity: boolean;
  takesUser: boolean;
  takesApiKey: boolean;
  /** Whether it ranks its rows by a metric: the Top 10. */
  takesRanking: boolean;
  /** Whose requests it needs the user to see, or null. */
  requires: ReportRequirement;
}

/** Whether a user of a report's scope may run a report. */
export function canRun(definition: ReportDefinition, scope: ProxyUsageReport["scope"]): boolean {
  if (definition.requires === "otherAccounts") return scope === "all";
  if (definition.requires === "otherUsers") return scope !== "own";
  return true;
}

/** Why a user may not run a report. */
export function whyNot(definition: ReportDefinition): string {
  if (definition.requires === "otherAccounts") return gettext("Only a superuser sees other accounts' requests.");
  return gettext("Only an account's admins see other users' requests.");
}

/** The reports, in the menu's order. */
export const REPORTS: ReportDefinition[] = [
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
      "The ten users, API keys, accounts, models, paths and days that rank first by cost, tokens, requests or errors.",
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
    kind: "path",
    name: gettext("Usage by path"),
    description: gettext("Requests, tokens and cost per path of the provider's API, e.g. chat/completions."),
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
export function reportDefinition(kind: ReportKind): ReportDefinition {
  const definition = REPORTS.find((report) => report.kind === kind);
  if (!definition) throw new Error(`Unknown report: ${kind}`);
  return definition;
}

/**
 * The current billing period, the default range of every report: this calendar month, in UTC, e.g. 2026-12-01 to
 * 2026-12-31.
 *
 * @param today - The day to take the month of; by default, now.
 * @returns The month's first and last days, YYYY-MM-DD.
 */
export function currentBillingPeriod(today: Date = new Date()): { start: string; end: string } {
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const first = new Date(Date.UTC(year, month, 1));
  // day 0 of the next month is this month's last day.
  const last = new Date(Date.UTC(year, month + 1, 0));
  return { start: first.toISOString().slice(0, 10), end: last.toISOString().slice(0, 10) };
}

/** A report's parameters, as the form holds them. A null start or end is the api's default. */
export interface ReportParameters {
  granularity: Granularity;
  start: string | null;
  end: string | null;
  user: number | null;
  apiKey: string | null;
  /** The metric that the Top 10 ranks by. */
  rankBy: Metric;
}

/**
 * The usage api's query of a report: its parameters, without those that the report doesn't take. A report that isn't
 * per period asks for days, whose default range is the last 30 days, and which the Top 10 ranks.
 */
export function reportQuery(kind: ReportKind, parameters: ReportParameters): ProxyUsageQuery {
  const definition = reportDefinition(kind);
  const query: ProxyUsageQuery = { granularity: "day", start: parameters.start, end: parameters.end };
  if (definition.takesGranularity) query.granularity = parameters.granularity;
  if (definition.takesUser) query.user = parameters.user;
  if (definition.takesApiKey) query.apiKey = parameters.apiKey;
  return query;
}

/** A cell: its text in the table, and its value in the CSV. */
export interface ReportCell {
  text: string;
  csv: string | number;
}

/** A column: its header in the table, and in the CSV. */
export interface ReportColumn {
  header: string;
  csvHeader: string;
  /** Whether it holds numbers, which the table aligns to the right. */
  numeric?: boolean;
}

/** A table of a report, which the tab renders, prints and downloads. */
export interface ReportTable {
  title: string;
  /** The table's part of the CSV's file name, e.g. "usage-by-day". */
  csvName: string;
  columns: ReportColumn[];
  rows: ReportCell[][];
  /** The totals row, or null. */
  totals: ReportCell[] | null;
  /** What the table says when it has no rows. */
  empty: string;
}

/** A name, e.g. of an API key, as a cell. */
function nameCell(name: string): ReportCell {
  return { text: name, csv: name };
}

/** A whole number as a cell. */
function integerCell(value: number): ReportCell {
  return { text: formatInteger(value), csv: value };
}

/** A cost, in USD, as a cell. */
function costCell(value: number): ReportCell {
  return { text: formatCost(value), csv: value };
}

/** An error rate as a cell: a fraction in the CSV, e.g. 0.025. */
function errorRateCell(totals: Pick<ProxyUsageTotals, "requests" | "errors">): ReportCell {
  let fraction: number | string = "";
  if (totals.requests) fraction = Number((totals.errors / totals.requests).toFixed(4));
  return { text: formatErrorRate(totals), csv: fraction };
}

const USAGE_COLUMNS: ReportColumn[] = [
  { header: gettext("Requests"), csvHeader: "requests", numeric: true },
  { header: gettext("Errors"), csvHeader: "errors", numeric: true },
  { header: gettext("Error rate"), csvHeader: "error_rate", numeric: true },
  { header: gettext("Prompt tokens"), csvHeader: "prompt_tokens", numeric: true },
  { header: gettext("Completion tokens"), csvHeader: "completion_tokens", numeric: true },
  { header: gettext("Total tokens"), csvHeader: "total_tokens", numeric: true },
  { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
];

/** The usage columns' cells of a set of requests. */
function usageCells(usage: ProxyUsageTotals): ReportCell[] {
  return [
    integerCell(usage.requests),
    integerCell(usage.errors),
    errorRateCell(usage),
    integerCell(usage.promptTokens),
    integerCell(usage.completionTokens),
    integerCell(usage.totalTokens),
    costCell(usage.cost),
  ];
}

const ERROR_COLUMNS: ReportColumn[] = [
  { header: gettext("Requests"), csvHeader: "requests", numeric: true },
  { header: gettext("Errors"), csvHeader: "errors", numeric: true },
  { header: gettext("Error rate"), csvHeader: "error_rate", numeric: true },
];

/** The error columns' cells of a set of requests. */
function errorCells(usage: Pick<ProxyUsageTotals, "requests" | "errors">): ReportCell[] {
  return [integerCell(usage.requests), integerCell(usage.errors), errorRateCell(usage)];
}

/** The name of a user of the report: their username, or a placeholder for a user who was deleted. */
export function userName(username: string | null | undefined): string {
  if (username) return username;
  return gettext("(deleted user)");
}

/** The name of an API key of the report: its name, or what stands in for requests without a key. */
export function apiKeyName(keyId: string | null, name: string | null | undefined): string {
  if (keyId === null) return gettext("No API key");
  if (name) return name;
  return gettext("(deleted key)");
}

/** The name of an account: its company name, and its number. */
export function accountName(name: string, accountNumber: string): string {
  if (!name) return accountNumber;
  return interpolate(gettext("%(name)s (%(number)s)"), { name, number: accountNumber });
}

/** The name of a model, or what stands in for requests that no model answered. */
export function modelName(model: string): string {
  if (model) return model;
  return gettext("(no model)");
}

/** A row of a breakdown, by API key or by user: its name and its usage. */
interface NamedUsage {
  name: string;
  usage: ProxyUsageTotals;
}

function apiKeyRows(report: ProxyUsageReport): NamedUsage[] {
  const rows: NamedUsage[] = [];
  for (const apiKey of report.apiKeys) {
    rows.push({ name: apiKeyName(apiKey.keyId, apiKey.name), usage: apiKey });
  }
  return rows;
}

function userRows(report: ProxyUsageReport): NamedUsage[] {
  const rows: NamedUsage[] = [];
  for (const user of report.users) {
    rows.push({ name: userName(user.username), usage: user });
  }
  return rows;
}

function accountRows(report: ProxyUsageReport): NamedUsage[] {
  const rows: NamedUsage[] = [];
  for (const account of report.accounts) {
    rows.push({ name: accountName(account.name, account.accountNumber), usage: account });
  }
  return rows;
}

function modelRows(report: ProxyUsageReport): NamedUsage[] {
  const rows: NamedUsage[] = [];
  for (const model of report.models) {
    rows.push({ name: modelName(model.model), usage: model });
  }
  return rows;
}

function pathRows(report: ProxyUsageReport): NamedUsage[] {
  const rows: NamedUsage[] = [];
  for (const path of report.paths) {
    rows.push({ name: `${path.method} ${path.path}`, usage: path });
  }
  return rows;
}

/** The days of the range, each named, e.g. "Dec 8, 2026". */
function dayRows(report: ProxyUsageReport): NamedUsage[] {
  const rows: NamedUsage[] = [];
  for (const period of report.periods) {
    rows.push({ name: periodName(period, report.granularity), usage: period });
  }
  return rows;
}

/** The periods, oldest first, as the api returns them, with the cells of the given columns. */
function periodRows(report: ProxyUsageReport, cells: (usage: ProxyUsageTotals) => ReportCell[]): ReportCell[][] {
  const rows: ReportCell[][] = [];
  for (const period of report.periods) {
    const name: ReportCell = { text: periodName(period, report.granularity), csv: period.start };
    rows.push([name, ...cells(period)]);
  }
  return rows;
}

/** The totals row, named "Total". */
function totalsRow(cells: ReportCell[]): ReportCell[] {
  return [{ text: gettext("Total"), csv: "total" }, ...cells];
}

const NO_REQUESTS = gettext("No requests in this range.");

function periodTable(report: ProxyUsageReport): ReportTable {
  return {
    title: gettext("Usage by period"),
    csvName: `usage-by-${report.granularity}`,
    columns: [{ header: gettext("Period"), csvHeader: "period_start" }, ...USAGE_COLUMNS],
    rows: periodRows(report, usageCells),
    totals: totalsRow(usageCells(report.totals)),
    empty: NO_REQUESTS,
  };
}

/** A breakdown's table: a row per name, costliest first, as the api sorts them, with the totals. */
function breakdownTable(title: string, csvName: string, header: string, rows: NamedUsage[], totals: ProxyUsageTotals) {
  const table: ReportTable = {
    title,
    csvName,
    columns: [{ header, csvHeader: "name" }, ...USAGE_COLUMNS],
    rows: [],
    totals: totalsRow(usageCells(totals)),
    empty: NO_REQUESTS,
  };
  for (const row of rows) {
    table.rows.push([nameCell(row.name), ...usageCells(row.usage)]);
  }
  return table;
}

/** An errors table of a breakdown: the rows with errors, most errors first. */
function errorBreakdownTable(title: string, csvName: string, header: string, rows: NamedUsage[]): ReportTable {
  const failing = rows.filter((row) => row.usage.errors > 0);
  failing.sort((a, b) => b.usage.errors - a.usage.errors);
  const table: ReportTable = {
    title,
    csvName,
    columns: [{ header, csvHeader: "name" }, ...ERROR_COLUMNS],
    rows: [],
    totals: null,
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
    totals: null,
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
      rows: periodRows(report, errorCells),
      totals: totalsRow(errorCells(report.totals)),
      empty: NO_REQUESTS,
    },
    statusTable(report),
    errorBreakdownTable(gettext("Errors by API key"), "errors-by-api-key", gettext("API key"), apiKeyRows(report)),
  ];
  if (report.scope !== "own") {
    tables.push(errorBreakdownTable(gettext("Errors by user"), "errors-by-user", gettext("User"), userRows(report)));
  }
  return tables;
}

/** The name of a metric, e.g. "Cost". */
function metricName(metric: Metric): string {
  const option = METRICS.find((candidate) => candidate.value === metric);
  if (option) return option.label;
  return metric;
}

/** The ten rows that rank first by a metric, as a table with their rank. Rows without any of it don't rank. */
function topTable(title: string, csvName: string, header: string, rows: NamedUsage[], rankBy: Metric): ReportTable {
  const ranked = rows.filter((row) => row.usage[rankBy] > 0);
  ranked.sort((a, b) => b.usage[rankBy] - a.usage[rankBy]);
  const table: ReportTable = {
    title,
    csvName,
    columns: [{ header: gettext("Rank"), csvHeader: "rank" }, { header, csvHeader: "name" }, ...USAGE_COLUMNS],
    rows: [],
    totals: null,
    empty: interpolate(gettext("Nothing to rank by %(metric)s in this range."), { metric: metricName(rankBy) }),
  };
  const top = ranked.slice(0, TOP_COUNT);
  top.forEach((row, index) => {
    const rank = index + 1;
    table.rows.push([{ text: String(rank), csv: rank }, nameCell(row.name), ...usageCells(row.usage)]);
  });
  return table;
}

/** The Top 10 tables: users and accounts only for those who see them. */
function topTables(report: ProxyUsageReport, rankBy: Metric): ReportTable[] {
  const by = metricName(rankBy).toLowerCase();
  const title = (what: string) => interpolate(what, { metric: by });
  const tables: ReportTable[] = [];
  if (report.scope !== "own") {
    tables.push(
      topTable(title(gettext("Top 10 users by %(metric)s")), "top-users", gettext("User"), userRows(report), rankBy),
    );
  }
  tables.push(
    topTable(
      title(gettext("Top 10 API keys by %(metric)s")),
      "top-api-keys",
      gettext("API key"),
      apiKeyRows(report),
      rankBy,
    ),
  );
  if (report.scope === "all") {
    tables.push(
      topTable(
        title(gettext("Top 10 accounts by %(metric)s")),
        "top-accounts",
        gettext("Account"),
        accountRows(report),
        rankBy,
      ),
    );
  }
  tables.push(
    topTable(title(gettext("Top 10 models by %(metric)s")), "top-models", gettext("Model"), modelRows(report), rankBy),
    topTable(title(gettext("Top 10 paths by %(metric)s")), "top-paths", gettext("Path"), pathRows(report), rankBy),
    topTable(title(gettext("Top 10 days by %(metric)s")), "top-days", gettext("Day"), dayRows(report), rankBy),
  );
  return tables;
}

/** The breakdown reports: their title, CSV name, name column, and rows. */
const BREAKDOWNS: Partial<Record<ReportKind, [string, string, string, (report: ProxyUsageReport) => NamedUsage[]]>> = {
  apiKey: [gettext("Usage by API key"), "usage-by-api-key", gettext("API key"), apiKeyRows],
  user: [gettext("Usage by user"), "usage-by-user", gettext("User"), userRows],
  account: [gettext("Usage by account"), "usage-by-account", gettext("Account"), accountRows],
  model: [gettext("Usage by model"), "usage-by-model", gettext("Model"), modelRows],
  path: [gettext("Usage by path"), "usage-by-path", gettext("Path"), pathRows],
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
  return [breakdownTable(title, csvName, header, rowsOf(report), report.totals)];
}

/** A table as CSV, with a header row, and its totals last. */
export function tableCsv(table: ReportTable): string {
  const lines: string[] = [];
  const headers = table.columns.map((column) => column.csvHeader);
  lines.push(headers.map(csvField).join(","));
  const rows = [...table.rows];
  if (table.totals) rows.push(table.totals);
  for (const row of rows) {
    lines.push(row.map((cell) => csvField(cell.csv)).join(","));
  }
  return `${lines.join("\n")}\n`;
}

/** A table's CSV file name, e.g. "openai-usage-by-day-2026-11-09-2026-12-08.csv". */
export function tableCsvFileName(report: ProxyUsageReport, table: ReportTable): string {
  return `${report.proxyName}-${table.csvName}-${report.start}-${report.end}.csv`;
}
