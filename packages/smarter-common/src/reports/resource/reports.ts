/**
 * The reports of a resource's Reports tab, for every kind that the resource usage reports cover (LLMClients, API
 * keys, Custom Domains, LLM tools, Extensions and MCPClients): what each one shows of a usage report (see ./api), as
 * tables that the tab renders, prints, and downloads as CSV.
 *
 * - period: the requests, errors, calls, tokens and cost per day, week, month or year, with the range's totals.
 * - top10: the ten users, API keys, accounts, models, Providers, sources, tools and days that rank first.
 * - one report per breakdown that applies to the resource's kind, which the report's breakdowns names: by user, API
 *   key, account, model, Provider, source (the LLMClient, Proxy or Guardrail that made the calls), tool, command, and
 *   the failed requests by HTTP status. Only an account's admins see other users' requests, and only a superuser
 *   other accounts'.
 */
import { gettext, interpolate } from "../../lib/i18n";
import { metricName, type MetricOption } from "../format";
import {
  accountName,
  apiKeyName,
  breakdownTable,
  costCell,
  dayRows,
  findReport,
  integerCell,
  modelName,
  nameCell,
  periodRows,
  topTable,
  totalsRow,
  unattributedName,
  userName,
  type NamedUsage,
  type ReportDefinition,
  type ReportTable,
  type UsageColumns,
  type UsageScope,
} from "../reports";

import type { ResourceUsageRelated, ResourceUsageReport, ResourceUsageTotals } from "./contract.gen";

/** A breakdown of a usage report, by the name of its field. */
export type Breakdown = ResourceUsageReport["breakdowns"][number];

/** A report of the menu: usage by period, the Top 10, or a breakdown. */
export type ResourceReportKindOfReport = "period" | "top10" | Breakdown;

/** A number that the trend chart can show, and that the Top 10 ranks by. */
export type ResourceMetric = "cost" | "totalTokens" | "calls" | "requests" | "errors";

/** The metrics, with their names, in the order the controls offer them. */
export const RESOURCE_METRICS: MetricOption<ResourceMetric>[] = [
  { value: "cost", label: gettext("Cost") },
  { value: "totalTokens", label: gettext("Tokens") },
  { value: "calls", label: gettext("Calls") },
  { value: "requests", label: gettext("Requests") },
  { value: "errors", label: gettext("Errors") },
];

/** What a report needs: that the user sees other users' requests (an account's admins), or other accounts' (a superuser). */
export type ReportRequirement = "otherUsers" | "otherAccounts" | null;

/** A report of a resource's tab: its definition, and what it needs. */
export interface ResourceReportDefinition extends ReportDefinition<ResourceReportKindOfReport> {
  requires: ReportRequirement;
}

/**
 * A breakdown's report, which filters by user and API key, as the api does: users by API key only, and API keys by
 * user only.
 */
function breakdownReport(
  kind: Breakdown,
  name: string,
  description: string,
  requires: ReportRequirement = null,
): ResourceReportDefinition {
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

/** The reports, in the menu's order. The menu lists a breakdown's only for the kinds that it applies to. */
export const RESOURCE_REPORTS: ResourceReportDefinition[] = [
  {
    kind: "period",
    name: gettext("Usage by period"),
    description: gettext("Requests, errors, calls, tokens and cost per day, week, month or year, with the totals."),
    takesGranularity: true,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
    requires: null,
  },
  {
    kind: "top10",
    name: gettext("Top 10"),
    description: gettext("The ten users, API keys, models, tools and days, and more, that rank first by a metric."),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: true,
    takesRanking: true,
    requires: null,
  },
  breakdownReport(
    "users",
    gettext("Usage by user"),
    gettext("Requests, calls, tokens and cost per user over the range."),
    "otherUsers",
  ),
  breakdownReport("apiKeys", gettext("Usage by API key"), gettext("Usage per Smarter API key over the range.")),
  breakdownReport(
    "accounts",
    gettext("Usage by account"),
    gettext("Usage per account over the range."),
    "otherAccounts",
  ),
  breakdownReport("models", gettext("Usage by model"), gettext("LLM calls, tokens and cost per model over the range.")),
  breakdownReport(
    "providers",
    gettext("Usage by provider"),
    gettext("LLM calls, tokens and cost per Provider over the range."),
  ),
  breakdownReport(
    "sources",
    gettext("Usage by source"),
    gettext("LLM calls, tokens and cost per LLMClient, Proxy and Guardrail that made them."),
  ),
  breakdownReport("tools", gettext("Usage by tool"), gettext("Calls of each plugin, MCPClient and Extension.")),
  breakdownReport(
    "commands",
    gettext("Requests by command"),
    gettext("Requests and errors per command, e.g. prompt, apply or get."),
  ),
  breakdownReport("statuses", gettext("Errors by status"), gettext("The failed requests per HTTP status.")),
];

/** The definition of a report. */
export function resourceReportDefinition(kind: ResourceReportKindOfReport): ResourceReportDefinition {
  return findReport(RESOURCE_REPORTS, kind);
}

/** Whether a report is about a breakdown, rather than usage by period or the Top 10. */
function isBreakdown(kind: ResourceReportKindOfReport): kind is Breakdown {
  return kind !== "period" && kind !== "top10";
}

/**
 * Whether the menu lists a report: usage by period and the Top 10 always, a breakdown only once the range's report
 * says that it applies to the resource's kind, e.g. the tools of an LLMClient, but not of an API key.
 */
export function isResourceReportOffered(
  definition: ResourceReportDefinition,
  report: ResourceUsageReport | null,
): boolean {
  if (!isBreakdown(definition.kind)) return true;
  return report !== null && report.breakdowns.includes(definition.kind);
}

/** Why a user of a report's scope may not run a report, or null if they may. */
export function whyNotResourceReport(definition: ResourceReportDefinition, scope: UsageScope): string | null {
  if (definition.requires === "otherUsers" && scope === "own") {
    return gettext("Only an account's admins see other users' requests.");
  }
  if (definition.requires === "otherAccounts" && scope !== "all") {
    return gettext("Only a superuser sees other accounts' requests.");
  }
  return null;
}

const USAGE: UsageColumns<ResourceUsageTotals> = {
  columns: [
    { header: gettext("Requests"), csvHeader: "requests", numeric: true },
    { header: gettext("Errors"), csvHeader: "errors", numeric: true },
    { header: gettext("Calls"), csvHeader: "calls", numeric: true },
    { header: gettext("Prompt tokens"), csvHeader: "prompt_tokens", numeric: true },
    { header: gettext("Completion tokens"), csvHeader: "completion_tokens", numeric: true },
    { header: gettext("Total tokens"), csvHeader: "total_tokens", numeric: true },
    { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
    { header: gettext("Unpriced calls"), csvHeader: "unpriced_calls", numeric: true },
  ],
  cells: (usage) => [
    integerCell(usage.requests),
    integerCell(usage.errors),
    integerCell(usage.calls),
    integerCell(usage.promptTokens),
    integerCell(usage.completionTokens),
    integerCell(usage.totalTokens),
    costCell(usage.cost),
    integerCell(usage.unpricedCalls),
  ],
};

/**
 * The usage of a breakdown whose rows share requests: one request may call several models, Providers or tools, or be
 * made by an LLMClient and its Guardrail. Their calls, tokens and cost foot to the range's; their requests and errors
 * are counted once in the range, so their totals are the range's own, not the rows' sums.
 */
const SHARED_USAGE: UsageColumns<ResourceUsageTotals> = {
  columns: USAGE.columns.map((column) =>
    column.csvHeader === "requests" || column.csvHeader === "errors" ? { ...column, summable: false } : column,
  ),
  cells: USAGE.cells,
};

/** The breakdowns whose rows share requests: see SHARED_USAGE. */
const SHARED_BREAKDOWNS: Breakdown[] = ["models", "providers", "sources", "tools"];

/** The kinds of the resources that took part in the requests, by name, as their record locators name them. */
const RELATED_KINDS: Record<string, string> = {
  llmclient: gettext("LLMClient"),
  proxy: gettext("Proxy"),
  guardrail: gettext("Guardrail"),
  provider: gettext("Provider"),
  pluginmeta: gettext("Plugin"),
  mcpclient: gettext("MCPClient"),
  extension: gettext("Extension"),
  vectorsearch: gettext("Vectorsearch"),
  vectorstore: gettext("Vectorstore"),
};

/**
 * The name of a resource that took part in the requests, with its kind, e.g. "support_bot (LLMClient)", a
 * placeholder for one that was deleted, or what stands in for the calls that no resource can be named for.
 */
export function relatedName(related: Pick<ResourceUsageRelated, "kind" | "name">): string {
  if (!related.kind) return unattributedName(related.name, gettext("(not attributed)"));
  const kind = RELATED_KINDS[related.kind] ?? related.kind;
  if (!related.name) return interpolate(gettext("(deleted %(kind)s)"), { kind });
  return interpolate(gettext("%(name)s (%(kind)s)"), { name: related.name, kind });
}

/** A user's name, or what stands in for the usage that no user can be named for: anonymous requests, say. */
export function resourceUserName(user: { userProfileId: number | null; username: string }): string {
  if (user.userProfileId === null) return gettext("(not attributed)");
  return userName(user.username);
}

/** The rows of a breakdown of usage, named. */
type Rows = (report: ResourceUsageReport) => NamedUsage<ResourceUsageTotals>[];

const ROWS: Record<Exclude<Breakdown, "commands" | "statuses">, Rows> = {
  users: (report) => report.users.map((user) => ({ name: resourceUserName(user), usage: user })),
  apiKeys: (report) => report.apiKeys.map((key) => ({ name: apiKeyName(key.keyId, key.name), usage: key })),
  accounts: (report) =>
    report.accounts.map((account) => ({ name: accountName(account.name, account.accountNumber), usage: account })),
  models: (report) => report.models.map((model) => ({ name: modelName(model.model), usage: model })),
  providers: (report) => report.providers.map((provider) => ({ name: relatedName(provider), usage: provider })),
  sources: (report) => report.sources.map((source) => ({ name: relatedName(source), usage: source })),
  tools: (report) => report.tools.map((tool) => ({ name: relatedName(tool), usage: tool })),
};

/** Each usage breakdown's title, CSV name, and the header of its names' column. */
const BREAKDOWN_TABLES: Record<keyof typeof ROWS, [string, string, string]> = {
  users: [gettext("Usage by user"), "usage-by-user", gettext("User")],
  apiKeys: [gettext("Usage by API key"), "usage-by-api-key", gettext("API key")],
  accounts: [gettext("Usage by account"), "usage-by-account", gettext("Account")],
  models: [gettext("Usage by model"), "usage-by-model", gettext("Model")],
  providers: [gettext("Usage by provider"), "usage-by-provider", gettext("Provider")],
  sources: [gettext("Usage by source"), "usage-by-source", gettext("Source")],
  tools: [gettext("Usage by tool"), "usage-by-tool", gettext("Tool")],
};

/** Each Top 10 table's title, of the metric, and its CSV name. */
const TOP_TABLES: Record<keyof typeof ROWS, [string, string]> = {
  users: [gettext("Top 10 users by %(metric)s"), "top-users"],
  apiKeys: [gettext("Top 10 API keys by %(metric)s"), "top-api-keys"],
  accounts: [gettext("Top 10 accounts by %(metric)s"), "top-accounts"],
  models: [gettext("Top 10 models by %(metric)s"), "top-models"],
  providers: [gettext("Top 10 providers by %(metric)s"), "top-providers"],
  sources: [gettext("Top 10 sources by %(metric)s"), "top-sources"],
  tools: [gettext("Top 10 tools by %(metric)s"), "top-tools"],
};

const NO_REQUESTS = gettext("No requests in this range.");

function periodTable(report: ResourceUsageReport): ReportTable {
  return {
    title: gettext("Usage by period"),
    csvName: `usage-by-${report.granularity}`,
    columns: [{ header: gettext("Period"), csvHeader: "period_start" }, ...USAGE.columns],
    rows: periodRows(report.periods, report.granularity, USAGE.cells),
    totals: totalsRow(USAGE.cells(report.totals)),
    empty: NO_REQUESTS,
  };
}

/** Whether the user sees a breakdown's rows: other users' only an account's admins, other accounts' a superuser. */
function sees(report: ResourceUsageReport, breakdown: Breakdown): boolean {
  if (!report.breakdowns.includes(breakdown)) return false;
  if (breakdown === "users") return report.scope !== "own";
  if (breakdown === "accounts") return report.scope === "all";
  return true;
}

/** The Top 10 tables of the breakdowns that apply, and that the user sees, then the days. */
function topTables(report: ResourceUsageReport, rankBy: ResourceMetric): ReportTable[] {
  const label = metricName(RESOURCE_METRICS, rankBy);
  const by = label.toLowerCase();
  const tables: ReportTable[] = [];
  for (const breakdown of Object.keys(ROWS) as (keyof typeof ROWS)[]) {
    if (!sees(report, breakdown)) continue;
    const [title, csvName] = TOP_TABLES[breakdown];
    const header = BREAKDOWN_TABLES[breakdown][2];
    tables.push(
      topTable(interpolate(title, { metric: by }), csvName, header, ROWS[breakdown](report), rankBy, label, USAGE),
    );
  }
  const days = dayRows(report.periods, report.granularity);
  const dayTitle = interpolate(gettext("Top 10 days by %(metric)s"), { metric: by });
  tables.push(topTable(dayTitle, "top-days", gettext("Day"), days, rankBy, label, USAGE));
  return tables;
}

function commandsTable(report: ResourceUsageReport): ReportTable {
  return {
    title: gettext("Requests by command"),
    csvName: "requests-by-command",
    columns: [
      { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("About"), csvHeader: "thing" },
      { header: gettext("Requests"), csvHeader: "requests", numeric: true },
      { header: gettext("Errors"), csvHeader: "errors", numeric: true },
    ],
    rows: report.commands.map((row) => [
      nameCell(row.command),
      nameCell(row.thing),
      integerCell(row.requests),
      integerCell(row.errors),
    ]),
    totals: totalsRow([nameCell(""), integerCell(report.totals.requests), integerCell(report.totals.errors)]),
    empty: NO_REQUESTS,
  };
}

function statusesTable(report: ResourceUsageReport): ReportTable {
  return {
    title: gettext("Errors by status"),
    csvName: "errors-by-status",
    columns: [
      { header: gettext("HTTP status"), csvHeader: "status" },
      { header: gettext("Requests"), csvHeader: "requests", numeric: true },
    ],
    rows: report.statuses.map((row) => [{ text: String(row.status), csv: row.status }, integerCell(row.requests)]),
    totals: totalsRow([integerCell(report.totals.errors)]),
    empty: gettext("No request failed in this range."),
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
export function resourceReportTables(
  kind: ResourceReportKindOfReport,
  report: ResourceUsageReport,
  rankBy: ResourceMetric = "cost",
): ReportTable[] {
  if (kind === "period") return [periodTable(report)];
  if (kind === "top10") return topTables(report, rankBy);
  if (kind === "commands") return [commandsTable(report)];
  if (kind === "statuses") return [statusesTable(report)];
  const [title, csvName, header] = BREAKDOWN_TABLES[kind];
  const usage = SHARED_BREAKDOWNS.includes(kind) ? SHARED_USAGE : USAGE;
  const table = breakdownTable(title, csvName, header, ROWS[kind](report), report.totals, usage, NO_REQUESTS);
  // a tool's calls aren't the range's LLM calls: its table's totals are its rows' sums.
  if (kind === "tools") table.totals = null;
  return [table];
}
