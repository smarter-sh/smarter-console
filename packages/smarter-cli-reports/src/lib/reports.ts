/**
 * The reports of the CLI Activity page's Reports tab: what each one shows of the cli's usage report (see ./api), as
 * tables that the tab renders, prints, and downloads as CSV. They are built from @smarter/common/reports, which draws
 * the tab.
 *
 * - period: the commands, errors, users, new users, API keys, accounts and anonymous commands per day, week, month or
 *   year, with the range's totals.
 * - top10: the ten commands, kinds of resource, users, API keys, accounts, resources and days that rank first by
 *   commands or errors.
 * - commands, kinds, users, apiKeys, accounts, resources: the commands per name, kind of resource, user, API key,
 *   account and resource over the range. Only an account's admins see other users' commands, and only a superuser
 *   other accounts'.
 * - failures: the failed commands per HTTP status, and the commands that failed most.
 */
import { gettext, interpolate } from "@smarter/common";
import {
  accountName,
  apiKeyName,
  dayRows,
  findReport,
  formatWhen,
  integerCell,
  metricName,
  nameCell,
  periodRows,
  topTable,
  totalsRow,
  userName,
  type MetricOption,
  type NamedUsage,
  type ReportCell,
  type ReportColumn,
  type ReportDefinition,
  type ReportTable,
  type UsageColumns,
  type UsageScope,
} from "@smarter/common/reports";

import type {
  CliCommandCount,
  CliHistoryEntry,
  CliUsagePeriod,
  CliUsageReport,
  CliUsageResource,
} from "../contract.gen";

/** The name of the reports' subject, in their printed titles and their CSV files' names. */
export const SUBJECT_NAME = "smarter-cli";

/** A report of the menu. */
export type ReportKind =
  "period" | "top10" | "commands" | "kinds" | "users" | "apiKeys" | "accounts" | "resources" | "failures";

/** A number that the Top 10 ranks by. */
export type Metric = "requests" | "errors";

/** The metrics that the Top 10 ranks by, with their names. */
export const METRICS: MetricOption<Metric>[] = [
  { value: "requests", label: gettext("Commands") },
  { value: "errors", label: gettext("Errors") },
];

/** A number of a period that the trend chart can show. */
export type ChartMetric = "requests" | "errors" | "users" | "newUsers" | "apiKeys";

/** The metrics of the trend chart, in the order its control offers them. */
export const CHART_METRICS: MetricOption<ChartMetric>[] = [
  { value: "requests", label: gettext("Commands") },
  { value: "errors", label: gettext("Errors") },
  { value: "users", label: gettext("Users") },
  { value: "newUsers", label: gettext("New users") },
  { value: "apiKeys", label: gettext("API keys") },
];

/** Whose commands a report needs the user to see: other users' (an account's admins), other accounts' (a superuser). */
export type ReportRequirement = "otherUsers" | "otherAccounts" | null;

/** A report of the tab: its definition, and whose commands it needs the user to see. */
export interface CliReportDefinition extends ReportDefinition<ReportKind> {
  requires: ReportRequirement;
}

/** Why a user of a report's scope may not run a report, or null if they may. */
export function whyNot(definition: CliReportDefinition, scope: UsageScope): string | null {
  if (definition.requires === "otherUsers" && scope === "own") {
    return gettext("Only an account's admins see other users' commands.");
  }
  if (definition.requires === "otherAccounts" && scope !== "all") {
    return gettext("Only a superuser sees other accounts' commands.");
  }
  return null;
}

/**
 * A report over the range, which filters by user and API key, as the api does: the users by API key only, and the API
 * keys by user only.
 */
function rangeReport(
  kind: ReportKind,
  name: string,
  description: string,
  requires: ReportRequirement = null,
): CliReportDefinition {
  return {
    kind,
    name,
    description,
    takesGranularity: false,
    takesUser: kind !== "users",
    takesApiKey: kind !== "apiKeys",
    takesRanking: false,
    requires,
  };
}

/** The reports, in the menu's order. */
export const REPORTS: CliReportDefinition[] = [
  {
    kind: "period",
    name: gettext("Activity by period"),
    description: gettext(
      "Commands, errors, users, new users and API keys per day, week, month or year, with the range's totals.",
    ),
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
      "The ten commands, kinds of resource, users, API keys, resources and days that rank first by commands or errors.",
    ),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: true,
    takesRanking: true,
    requires: null,
  },
  rangeReport(
    "commands",
    gettext("Commands"),
    gettext("Each command, e.g. apply, get or deploy: how often, by how many users, and how often it failed."),
  ),
  rangeReport(
    "kinds",
    gettext("Kinds of resource"),
    gettext("The commands about each kind of resource, e.g. LLMClient or Secret."),
  ),
  rangeReport(
    "users",
    gettext("Users"),
    gettext("The commands of each user, and when they first and last used the cli."),
    "otherUsers",
  ),
  rangeReport("apiKeys", gettext("API keys"), gettext("The commands sent with each Smarter API key.")),
  rangeReport("accounts", gettext("Accounts"), gettext("The commands of each account's users."), "otherAccounts"),
  rangeReport(
    "resources",
    gettext("Resources"),
    gettext("The resources that the commands were sent to, and how often they changed them."),
  ),
  rangeReport(
    "failures",
    gettext("Failures"),
    gettext("The failed commands per HTTP status, and the commands that failed most."),
  ),
];

/** The definition of a report. */
export function reportDefinition(kind: ReportKind): CliReportDefinition {
  return findReport(REPORTS, kind);
}

/** A row's commands and errors. */
type Counts = { requests: number; errors: number };

const COUNTS: UsageColumns<Counts> = {
  columns: [
    { header: gettext("Commands"), csvHeader: "requests", numeric: true },
    { header: gettext("Errors"), csvHeader: "errors", numeric: true },
  ],
  cells: (usage) => [integerCell(usage.requests), integerCell(usage.errors)],
};

// a period's users, API keys and accounts are distinct counts: one that sent commands on two days counts once in the
// range, so these columns' totals are the range's own, not their rows' sums. New users foot: a user is new once ever.
const PERIOD_COLUMNS: ReportColumn[] = [
  { header: gettext("Period"), csvHeader: "period_start" },
  ...COUNTS.columns,
  { header: gettext("Users"), csvHeader: "users", numeric: true, summable: false },
  { header: gettext("New users"), csvHeader: "new_users", numeric: true },
  { header: gettext("API keys"), csvHeader: "api_keys", numeric: true, summable: false },
  { header: gettext("Accounts"), csvHeader: "accounts", numeric: true, summable: false },
  { header: gettext("Anonymous"), csvHeader: "anonymous", numeric: true },
];

const NO_COMMANDS = gettext("No commands in this range.");

/** A user's name: theirs, or what stands in for the anonymous commands. */
export function cliUserName(user: { userProfileId: number | null; username: string }): string {
  if (user.userProfileId === null) return gettext("(anonymous)");
  return userName(user.username);
}

/** A resource's name, with its kind, e.g. "support_bot (llmclient)", or a placeholder for one that was deleted. */
export function resourceName(resource: Pick<CliUsageResource, "kind" | "name">): string {
  if (!resource.name) return interpolate(gettext("(deleted %(kind)s)"), { kind: resource.kind });
  return interpolate(gettext("%(name)s (%(kind)s)"), { name: resource.name, kind: resource.kind });
}

/** What a command was: its name and what it was about, e.g. "apply Secret", and what it was sent to, if anything. */
export function commandName(
  entry: Pick<CliHistoryEntry, "command" | "thing" | "targetName" | "targetLocator">,
): string {
  const command = [entry.command, entry.thing].filter(Boolean).join(" ");
  const target = entry.targetName || entry.targetLocator;
  if (!target) return command;
  return interpolate(gettext("%(command)s → %(target)s"), { command, target });
}

/** When something happened, as a cell, or a dash for never. */
export function whenCell(when: string | null): ReportCell {
  if (!when) return { text: "—", csv: "" };
  return { text: formatWhen(when), csv: when };
}

/** A kind's commands, by name, e.g. "apply 3 · get 2". */
export function commandCounts(commands: CliCommandCount[]): string {
  return commands.map((command) => `${command.command} ${command.requests}`).join(" · ");
}

function periodCells(period: CliUsagePeriod): ReportCell[] {
  return [
    ...COUNTS.cells(period),
    integerCell(period.users),
    integerCell(period.newUsers),
    integerCell(period.apiKeys),
    integerCell(period.accounts),
    integerCell(period.anonymous),
  ];
}

function periodTable(report: CliUsageReport): ReportTable {
  const totals = report.totals;
  return {
    title: gettext("Activity by period"),
    csvName: `activity-by-${report.granularity}`,
    columns: PERIOD_COLUMNS,
    rows: periodRows(report.periods, report.granularity, periodCells),
    totals: totalsRow([
      ...COUNTS.cells(totals),
      integerCell(totals.users),
      // the range has no new users of its own: they are its periods' added up.
      nameCell(""),
      integerCell(totals.apiKeys),
      integerCell(totals.accounts),
      integerCell(totals.anonymous),
    ]),
    empty: NO_COMMANDS,
  };
}

/** The rows of a breakdown that the Top 10 ranks, named. */
type Rows = (report: CliUsageReport) => NamedUsage<Counts>[];

/** The breakdowns that the Top 10 ranks, with each one's title, CSV name and the header of its names' column. */
const TOP_TABLES: { key: string; rows: Rows; title: string; csvName: string; header: string }[] = [
  {
    key: "commands",
    rows: (report) => report.commands.map((row) => ({ name: row.command, usage: row })),
    title: gettext("Top 10 commands by %(metric)s"),
    csvName: "top-commands",
    header: gettext("Command"),
  },
  {
    key: "kinds",
    rows: (report) => report.kinds.map((row) => ({ name: row.thing, usage: row })),
    title: gettext("Top 10 kinds of resource by %(metric)s"),
    csvName: "top-kinds",
    header: gettext("Kind"),
  },
  {
    key: "users",
    rows: (report) => report.users.map((row) => ({ name: cliUserName(row), usage: row })),
    title: gettext("Top 10 users by %(metric)s"),
    csvName: "top-users",
    header: gettext("User"),
  },
  {
    key: "apiKeys",
    rows: (report) => report.apiKeys.map((row) => ({ name: apiKeyName(row.keyId, row.name), usage: row })),
    title: gettext("Top 10 API keys by %(metric)s"),
    csvName: "top-api-keys",
    header: gettext("API key"),
  },
  {
    key: "accounts",
    rows: (report) => report.accounts.map((row) => ({ name: accountName(row.name, row.accountNumber), usage: row })),
    title: gettext("Top 10 accounts by %(metric)s"),
    csvName: "top-accounts",
    header: gettext("Account"),
  },
  {
    key: "resources",
    rows: (report) => report.resources.map((row) => ({ name: resourceName(row), usage: row })),
    title: gettext("Top 10 resources by %(metric)s"),
    csvName: "top-resources",
    header: gettext("Resource"),
  },
];

/** Whether the user sees a breakdown's rows: other users' only an account's admins, other accounts' a superuser. */
function sees(report: CliUsageReport, key: string): boolean {
  if (key === "users") return report.scope !== "own";
  if (key === "accounts") return report.scope === "all";
  return true;
}

function topTables(report: CliUsageReport, rankBy: Metric): ReportTable[] {
  const label = metricName(METRICS, rankBy);
  const by = label.toLowerCase();
  const tables: ReportTable[] = [];
  for (const top of TOP_TABLES) {
    if (!sees(report, top.key)) continue;
    const title = interpolate(top.title, { metric: by });
    tables.push(topTable(title, top.csvName, top.header, top.rows(report), rankBy, label, COUNTS));
  }
  const days = dayRows(report.periods, report.granularity);
  const dayTitle = interpolate(gettext("Top 10 days by %(metric)s"), { metric: by });
  tables.push(topTable(dayTitle, "top-days", gettext("Day"), days, rankBy, label, COUNTS));
  return tables;
}

function commandsTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("Commands"),
    csvName: "commands",
    columns: [
      { header: gettext("Command"), csvHeader: "command" },
      ...COUNTS.columns,
      // a user who sent two commands counts once in the range.
      { header: gettext("Users"), csvHeader: "users", numeric: true, summable: false },
    ],
    rows: report.commands.map((row) => [nameCell(row.command), ...COUNTS.cells(row), integerCell(row.users)]),
    totals: totalsRow([...COUNTS.cells(report.totals), integerCell(report.totals.users)]),
    empty: NO_COMMANDS,
  };
}

function kindsTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("Kinds of resource"),
    csvName: "kinds",
    columns: [
      { header: gettext("Kind"), csvHeader: "thing" },
      ...COUNTS.columns,
      { header: gettext("Commands by name"), csvHeader: "commands" },
    ],
    rows: report.kinds.map((row) => [nameCell(row.thing), ...COUNTS.cells(row), nameCell(commandCounts(row.commands))]),
    totals: totalsRow([...COUNTS.cells(report.totals), nameCell("")]),
    empty: NO_COMMANDS,
  };
}

function usersTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("Users"),
    csvName: "users",
    columns: [
      { header: gettext("User"), csvHeader: "username" },
      ...COUNTS.columns,
      { header: gettext("First used"), csvHeader: "first_used_at" },
      { header: gettext("Last used"), csvHeader: "last_used_at" },
    ],
    rows: report.users.map((row) => [
      nameCell(cliUserName(row)),
      ...COUNTS.cells(row),
      whenCell(row.firstUsedAt),
      whenCell(row.lastUsedAt),
    ]),
    totals: totalsRow([...COUNTS.cells(report.totals), nameCell(""), nameCell("")]),
    empty: NO_COMMANDS,
  };
}

function apiKeysTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("API keys"),
    csvName: "api-keys",
    columns: [
      { header: gettext("API key"), csvHeader: "name" },
      ...COUNTS.columns,
      { header: gettext("Last used"), csvHeader: "last_used_at" },
    ],
    rows: report.apiKeys.map((row) => [
      nameCell(apiKeyName(row.keyId, row.name)),
      ...COUNTS.cells(row),
      whenCell(row.lastUsedAt),
    ]),
    totals: totalsRow([...COUNTS.cells(report.totals), nameCell("")]),
    empty: NO_COMMANDS,
  };
}

function accountsTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("Accounts"),
    csvName: "accounts",
    columns: [
      { header: gettext("Account"), csvHeader: "name" },
      ...COUNTS.columns,
      { header: gettext("Users"), csvHeader: "users", numeric: true },
    ],
    rows: report.accounts.map((row) => [
      nameCell(accountName(row.name, row.accountNumber)),
      ...COUNTS.cells(row),
      integerCell(row.users),
    ]),
    totals: totalsRow([...COUNTS.cells(report.totals), integerCell(report.totals.users)]),
    empty: NO_COMMANDS,
  };
}

function resourcesTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("Resources"),
    csvName: "resources",
    columns: [
      { header: gettext("Resource"), csvHeader: "name" },
      { header: gettext("Record locator"), csvHeader: "record_locator" },
      ...COUNTS.columns,
      { header: gettext("Changes"), csvHeader: "changes", numeric: true },
      { header: gettext("Last used"), csvHeader: "last_used_at" },
    ],
    rows: report.resources.map((row) => [
      nameCell(resourceName(row)),
      nameCell(row.recordLocator),
      ...COUNTS.cells(row),
      integerCell(row.changes),
      whenCell(row.lastUsedAt),
    ]),
    // only the commands sent to a resource are its rows', so its totals are their sums.
    totals: null,
    empty: gettext("No command was sent to a resource in this range."),
  };
}

function statusesTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("Errors by status"),
    csvName: "errors-by-status",
    columns: [
      { header: gettext("HTTP status"), csvHeader: "status" },
      { header: gettext("Commands"), csvHeader: "requests", numeric: true },
    ],
    rows: report.statuses.map((row) => [{ text: String(row.status), csv: row.status }, integerCell(row.requests)]),
    totals: totalsRow([integerCell(report.totals.errors)]),
    empty: gettext("No command failed in this range."),
  };
}

function failuresTable(report: CliUsageReport): ReportTable {
  return {
    title: gettext("Failed commands"),
    csvName: "failed-commands",
    columns: [
      { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("Kind"), csvHeader: "thing" },
      { header: gettext("HTTP status"), csvHeader: "status" },
      { header: gettext("Commands"), csvHeader: "requests", numeric: true },
    ],
    rows: report.failures.map((row) => [
      nameCell(row.command),
      nameCell(row.thing),
      { text: String(row.status), csv: row.status },
      integerCell(row.requests),
    ]),
    totals: totalsRow([nameCell(""), nameCell(""), integerCell(report.totals.errors)]),
    empty: gettext("No command failed in this range."),
  };
}

/**
 * The tables of a report.
 *
 * @param kind - The report.
 * @param report - The usage api's report of its query.
 * @param rankBy - The metric that the Top 10 ranks by.
 * @returns The tables, in the order the tab shows them.
 */
export function reportTables(kind: ReportKind, report: CliUsageReport, rankBy: Metric = "requests"): ReportTable[] {
  switch (kind) {
    case "period":
      return [periodTable(report)];
    case "top10":
      return topTables(report, rankBy);
    case "commands":
      return [commandsTable(report)];
    case "kinds":
      return [kindsTable(report)];
    case "users":
      return [usersTable(report)];
    case "apiKeys":
      return [apiKeysTable(report)];
    case "accounts":
      return [accountsTable(report)];
    case "resources":
      return [resourcesTable(report)];
    case "failures":
      return [statusesTable(report), failuresTable(report)];
  }
}
