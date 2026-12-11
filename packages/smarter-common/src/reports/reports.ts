/**
 * The parts of a usage report's tab that don't depend on its resource: a report's definition, parameters and query,
 * the names of users, API keys, accounts and models, and the tables that the tab renders, prints and downloads as
 * CSV. A Proxy's and a Provider's Reports tabs build their own reports from these (see ./UsageReports).
 */
import { formatCost } from "../components/ApiKeyManager/format";
import { gettext, interpolate } from "../lib/i18n";

import { csvField, formatInteger, periodName, type Granularity } from "./format";
// the shared report classes, for the views that draw their own report markup from these helpers, e.g. the Proxy's
// History: see index.tsx
import "./styles.css";

/** Whose usage the user sees: everyone's (a superuser), their account's (an account's admins), or their own. */
export type UsageScope = "all" | "account" | "own";

/** The apiKey of the usage without an API key. */
export const NO_API_KEY = "none";

/** What every usage report has, whatever its resource: its query, its scope, and its users and API keys. */
export interface UsageReportBase {
  granularity: Granularity;
  start: string;
  end: string;
  user: number | null;
  apiKey: string | null;
  scope: UsageScope;
  users: { userProfileId: number | null; username: string }[];
  apiKeys: { keyId: string | null; name: string }[];
}

/** A usage report api's query string: each field is optional. */
export interface UsageQuery {
  granularity?: Granularity;
  start?: string | null;
  end?: string | null;
  user?: number | null;
  apiKey?: string | null;
}

/** A report's name, what it shows, and which parameters it takes besides its range. */
export interface ReportDefinition<K extends string = string> {
  kind: K;
  name: string;
  description: string;
  /** Whether it is per period, and so takes a granularity. */
  takesGranularity: boolean;
  takesUser: boolean;
  takesApiKey: boolean;
  /** Whether it ranks its rows by a metric: the Top 10. */
  takesRanking: boolean;
}

/** The definition of a report among a tab's reports. */
export function findReport<D extends ReportDefinition>(reports: D[], kind: string): D {
  const definition = reports.find((report) => report.kind === kind);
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
export interface ReportParameters<M extends string = string> {
  granularity: Granularity;
  start: string | null;
  end: string | null;
  user: number | null;
  apiKey: string | null;
  /** The metric that the Top 10 ranks by. */
  rankBy: M;
}

/**
 * The usage api's query of a report: its parameters, without those that the report doesn't take. A report that isn't
 * per period asks for days, which the Top 10 ranks.
 */
export function reportQuery(definition: ReportDefinition, parameters: ReportParameters): UsageQuery {
  const query: UsageQuery = { granularity: "day", start: parameters.start, end: parameters.end };
  if (definition.takesGranularity) query.granularity = parameters.granularity;
  if (definition.takesUser) query.user = parameters.user;
  if (definition.takesApiKey) query.apiKey = parameters.apiKey;
  return query;
}

/** The name of a user of the report: their username, or a placeholder for a user who was deleted. */
export function userName(username: string | null | undefined): string {
  if (username) return username;
  return gettext("(deleted user)");
}

/** The name of an API key of the report: its name, or what stands in for the usage without a key. */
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

/** The name of a model, or what stands in for the usage that no model answered. */
export function modelName(model: string): string {
  if (model) return model;
  return gettext("(no model)");
}

/** A choice of a filter. */
export interface FilterOption<T> {
  value: T;
  label: string;
}

/** The users and API keys of a report, as the filters' choices, with the chosen ones, if they aren't in it. */
export function filterOptions(report: UsageReportBase | null, parameters: ReportParameters) {
  const users: FilterOption<number>[] = [];
  for (const row of report?.users ?? []) {
    if (row.userProfileId === null) continue;
    users.push({ value: row.userProfileId, label: userName(row.username) });
  }
  const chosenUser = parameters.user;
  if (chosenUser !== null && !users.some((option) => option.value === chosenUser)) {
    users.push({ value: chosenUser, label: interpolate(gettext("User %(id)s"), { id: chosenUser }) });
  }
  const apiKeys: FilterOption<string>[] = [];
  for (const row of report?.apiKeys ?? []) {
    apiKeys.push({ value: row.keyId ?? NO_API_KEY, label: apiKeyName(row.keyId, row.name) });
  }
  const chosenKey = parameters.apiKey;
  if (chosenKey !== null && !apiKeys.some((option) => option.value === chosenKey)) {
    const label = chosenKey === NO_API_KEY ? gettext("No API key") : chosenKey;
    apiKeys.push({ value: chosenKey, label });
  }
  return { users, apiKeys };
}

/** The filters of a report, named, e.g. "User: admin · API key: production_backend", or "". */
export function describeFilters(report: UsageReportBase, definition: ReportDefinition): string {
  const parts: string[] = [];
  if (definition.takesUser && report.user !== null) {
    const user = report.users.find((row) => row.userProfileId === report.user);
    const name = user ? userName(user.username) : String(report.user);
    parts.push(interpolate(gettext("User: %(name)s"), { name }));
  }
  if (definition.takesApiKey && report.apiKey !== null) {
    const keyId = report.apiKey === NO_API_KEY ? null : report.apiKey;
    const apiKey = report.apiKeys.find((row) => row.keyId === keyId);
    const name = apiKey ? apiKeyName(apiKey.keyId, apiKey.name) : apiKeyName(keyId, report.apiKey);
    parts.push(interpolate(gettext("API key: %(name)s"), { name }));
  }
  return parts.join(" · ");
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
export function nameCell(name: string): ReportCell {
  return { text: name, csv: name };
}

/** A whole number as a cell. */
export function integerCell(value: number): ReportCell {
  return { text: formatInteger(value), csv: value };
}

/** A cost, in USD, as a cell. */
export function costCell(value: number): ReportCell {
  return { text: formatCost(value), csv: value };
}

/** The totals row, named "Total". */
export function totalsRow(cells: ReportCell[]): ReportCell[] {
  return [{ text: gettext("Total"), csv: "total" }, ...cells];
}

/** A row of a breakdown: its name and its usage. */
export interface NamedUsage<U> {
  name: string;
  usage: U;
}

/** How a tab writes a usage's cells: its columns, and the cells of a usage in them. */
export interface UsageColumns<U> {
  columns: ReportColumn[];
  cells: (usage: U) => ReportCell[];
}

/** The periods of a report, oldest first, as the api returns them, each named, with its usage's cells. */
export function periodRows<P extends { start: string; end: string }>(
  periods: P[],
  granularity: Granularity,
  cells: (usage: P) => ReportCell[],
): ReportCell[][] {
  const rows: ReportCell[][] = [];
  for (const period of periods) {
    const name: ReportCell = { text: periodName(period, granularity), csv: period.start };
    rows.push([name, ...cells(period)]);
  }
  return rows;
}

/** The days of the range, each named, e.g. "Dec 8, 2026", with their usage. */
export function dayRows<P extends { start: string; end: string }>(
  periods: P[],
  granularity: Granularity,
): NamedUsage<P>[] {
  const rows: NamedUsage<P>[] = [];
  for (const period of periods) {
    rows.push({ name: periodName(period, granularity), usage: period });
  }
  return rows;
}

/** A breakdown's table: a row per name, costliest first, as the api sorts them, with the totals. */
export function breakdownTable<U>(
  title: string,
  csvName: string,
  header: string,
  rows: NamedUsage<U>[],
  totals: U,
  usage: UsageColumns<U>,
  empty: string,
): ReportTable {
  const table: ReportTable = {
    title,
    csvName,
    columns: [{ header, csvHeader: "name" }, ...usage.columns],
    rows: [],
    totals: totalsRow(usage.cells(totals)),
    empty,
  };
  for (const row of rows) {
    table.rows.push([nameCell(row.name), ...usage.cells(row.usage)]);
  }
  return table;
}

/** The number of rows of each table of the Top 10 report. */
export const TOP_COUNT = 10;

/**
 * The ten rows that rank first by a metric, as a table with their rank. Rows without any of it don't rank.
 *
 * @param title - The table's title, e.g. "Top 10 users by cost".
 * @param csvName - The table's part of the CSV's file name.
 * @param header - The header of the rows' names, e.g. "User".
 * @param rows - The rows, named.
 * @param rankBy - The usage's field that they rank by.
 * @param metricLabel - The metric's name, e.g. "Cost", for the empty table's message.
 * @param usage - The usage's columns.
 */
export function topTable<U, M extends keyof U & string>(
  title: string,
  csvName: string,
  header: string,
  rows: NamedUsage<U>[],
  rankBy: M,
  metricLabel: string,
  usage: UsageColumns<U>,
): ReportTable {
  const value = (row: NamedUsage<U>) => Number(row.usage[rankBy]);
  const ranked = rows.filter((row) => value(row) > 0);
  ranked.sort((a, b) => value(b) - value(a));
  const table: ReportTable = {
    title,
    csvName,
    columns: [{ header: gettext("Rank"), csvHeader: "rank" }, { header, csvHeader: "name" }, ...usage.columns],
    rows: [],
    totals: null,
    empty: interpolate(gettext("Nothing to rank by %(metric)s in this range."), { metric: metricLabel }),
  };
  const top = ranked.slice(0, TOP_COUNT);
  top.forEach((row, index) => {
    const rank = index + 1;
    table.rows.push([{ text: String(rank), csv: rank }, nameCell(row.name), ...usage.cells(row.usage)]);
  });
  return table;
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

/**
 * A table's CSV file name, e.g. "openai-usage-by-day-2026-11-09-2026-12-08.csv".
 *
 * @param resourceName - The name of the report's resource, e.g. the Proxy's.
 * @param report - The report's range.
 * @param table - The table.
 */
export function tableCsvFileName(
  resourceName: string,
  report: { start: string; end: string },
  table: ReportTable,
): string {
  return `${resourceName}-${table.csvName}-${report.start}-${report.end}.csv`;
}
