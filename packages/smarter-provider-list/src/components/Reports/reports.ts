/**
 * The reports of a Provider's Reports tab: what each one shows of a usage report (see ./api), as tables that the tab
 * renders, prints, and downloads as CSV. They are built from @smarter/common/reports, which draws the tab.
 *
 * - period: the calls, tokens and cost per day, week, month or year, with the range's totals.
 * - apiKey, user, account, model, source: the usage per Smarter API key, user, account, LLM model or source (the
 *   LLMClient, Proxy or Guardrail that made the calls) over the range. Only an account's admins see other users'
 *   calls, and only a superuser other accounts'.
 * - top10: the ten users, API keys, accounts, models, sources and days that rank first by cost, tokens or calls.
 * - billing: what the provider itself billed over the range, beside what Smarter recorded: by day, by line of its
 *   invoice, by project, and by the provider's own API keys. Only a superuser gets it.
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
  periodName,
  periodRows,
  topTable,
  totalsRow,
  unattributedName,
  userName,
  type NamedUsage,
  type ReportColumn,
  type ReportDefinition,
  type ReportTable,
  type UsageColumns,
  type UsageScope,
} from "@smarter/common/reports";

import type {
  ProviderBilling,
  ProviderUsageReport,
  ProviderUsageSource,
  ProviderUsageTotals,
} from "../../contract.gen";

import { METRICS, type Metric } from "./format";

/** A report of the menu. */
export type ReportKind = "period" | "apiKey" | "user" | "account" | "model" | "source" | "top10" | "billing";

/**
 * What a report needs: that the user sees other users' calls (an account's admins), other accounts' (a superuser), or
 * the provider's billing (a superuser, for a provider whose billing Smarter reads).
 */
export type ReportRequirement = "otherUsers" | "otherAccounts" | "billing" | null;

/** A report of a Provider's tab: its definition, and what it needs. */
export interface ProviderReportDefinition extends ReportDefinition<ReportKind> {
  requires: ReportRequirement;
}

/**
 * Whether the menu shows a report to a user: the billing only to those whose report has it, so that no one else
 * learns of it; every other report to everyone, disabled when they can't run it.
 */
export function isOffered(definition: ProviderReportDefinition, report: ProviderUsageReport | null): boolean {
  if (definition.requires === "billing") return report !== null && report.billing !== null;
  return true;
}

/** Why a user of a report's scope may not run a report, or null if they may. */
export function whyNot(definition: ProviderReportDefinition, scope: UsageScope): string | null {
  if (definition.requires === "otherUsers" && scope === "own") {
    return gettext("Only an account's admins see other users' calls.");
  }
  const superuserOnly = definition.requires === "otherAccounts" || definition.requires === "billing";
  if (superuserOnly && scope !== "all") return gettext("Only a superuser sees other accounts' calls.");
  return null;
}

/** The reports, in the menu's order. */
export const REPORTS: ProviderReportDefinition[] = [
  {
    kind: "period",
    name: gettext("Usage by period"),
    description: gettext("Calls, tokens and cost per day, week, month or year, with the range's totals."),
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
      "The ten users, API keys, accounts, models, sources and days that rank first by cost, tokens or calls.",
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
    description: gettext("Calls, tokens and cost per Smarter API key over the range."),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: false,
    takesRanking: false,
    requires: null,
  },
  {
    kind: "user",
    name: gettext("Usage by user"),
    description: gettext("Calls, tokens and cost per user over the range."),
    takesGranularity: false,
    takesUser: false,
    takesApiKey: true,
    takesRanking: false,
    requires: "otherUsers",
  },
  {
    kind: "account",
    name: gettext("Usage by account"),
    description: gettext("Calls, tokens and cost per account over the range."),
    takesGranularity: false,
    takesUser: false,
    takesApiKey: true,
    takesRanking: false,
    requires: "otherAccounts",
  },
  {
    kind: "model",
    name: gettext("Usage by model"),
    description: gettext("Calls, tokens and cost per LLM model over the range."),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
    requires: null,
  },
  {
    kind: "source",
    name: gettext("Usage by source"),
    description: gettext("Calls, tokens and cost per LLMClient, Proxy and Guardrail that called the provider."),
    takesGranularity: false,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
    requires: null,
  },
  {
    kind: "billing",
    name: gettext("Provider billing"),
    description: gettext(
      "What the provider itself billed over the range, beside what Smarter recorded, with the provider's own API keys.",
    ),
    takesGranularity: false,
    takesUser: false,
    takesApiKey: false,
    takesRanking: false,
    requires: "billing",
  },
];

/** The definition of a report. */
export function reportDefinition(kind: ReportKind): ProviderReportDefinition {
  return findReport(REPORTS, kind);
}

/** The columns of a set of calls' usage, and its cells in them. */
export const USAGE: UsageColumns<ProviderUsageTotals> = {
  columns: [
    { header: gettext("Calls"), csvHeader: "calls", numeric: true },
    { header: gettext("Prompt tokens"), csvHeader: "prompt_tokens", numeric: true },
    { header: gettext("Completion tokens"), csvHeader: "completion_tokens", numeric: true },
    { header: gettext("Total tokens"), csvHeader: "total_tokens", numeric: true },
    { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
    { header: gettext("Unpriced calls"), csvHeader: "unpriced_calls", numeric: true },
  ],
  cells: (usage) => [
    integerCell(usage.requests),
    integerCell(usage.promptTokens),
    integerCell(usage.completionTokens),
    integerCell(usage.totalTokens),
    costCell(usage.cost),
    integerCell(usage.unpricedRequests),
  ],
};

/** The kinds of source, by name. */
const SOURCE_KINDS: Record<NonNullable<ProviderUsageSource["source"]>, string> = {
  llmclient: gettext("LLMClient"),
  proxy: gettext("Proxy"),
  guardrail: gettext("Guardrail"),
};

/** What stands in for the name of a source that was deleted. */
const DELETED_SOURCES: Record<NonNullable<ProviderUsageSource["source"]>, string> = {
  llmclient: gettext("(deleted LLMClient)"),
  proxy: gettext("(deleted Proxy)"),
  guardrail: gettext("(deleted Guardrail)"),
};

/**
 * The name of a source, with its kind, e.g. "support_bot (LLMClient)", a placeholder for one that was deleted, or
 * what stands in for the calls that no source can be named for.
 */
export function sourceName(source: ProviderUsageSource["source"], name: string): string {
  if (source === null) return unattributedName(name, gettext("(not attributed)"));
  if (!name) return DELETED_SOURCES[source];
  return interpolate(gettext("%(name)s (%(kind)s)"), { name, kind: SOURCE_KINDS[source] });
}

function apiKeyRows(report: ProviderUsageReport): NamedUsage<ProviderUsageTotals>[] {
  return report.apiKeys.map((apiKey) => ({ name: apiKeyName(apiKey.keyId, apiKey.name), usage: apiKey }));
}

/** The usage of each user, named. One model's report has its users, accounts and sources too. */
export function userRows(report: Pick<ProviderUsageReport, "users">): NamedUsage<ProviderUsageTotals>[] {
  return report.users.map((user) => ({ name: userName(user.username), usage: user }));
}

/** The usage of each account, named. */
export function accountRows(report: Pick<ProviderUsageReport, "accounts">): NamedUsage<ProviderUsageTotals>[] {
  return report.accounts.map((account) => ({ name: accountName(account.name, account.accountNumber), usage: account }));
}

function modelRows(report: ProviderUsageReport): NamedUsage<ProviderUsageTotals>[] {
  return report.models.map((model) => ({ name: modelName(model.model), usage: model }));
}

/** The usage of each source, named. */
export function sourceRows(report: Pick<ProviderUsageReport, "sources">): NamedUsage<ProviderUsageTotals>[] {
  return report.sources.map((source) => ({ name: sourceName(source.source, source.name), usage: source }));
}

/** What a table without rows says. */
export const NO_CALLS = gettext("No calls in this range.");

/** The usage per period, with the range's totals. */
export function periodTable(report: Pick<ProviderUsageReport, "granularity" | "periods" | "totals">): ReportTable {
  return {
    title: gettext("Usage by period"),
    csvName: `usage-by-${report.granularity}`,
    columns: [{ header: gettext("Period"), csvHeader: "period_start" }, ...USAGE.columns],
    rows: periodRows(report.periods, report.granularity, USAGE.cells),
    totals: totalsRow(USAGE.cells(report.totals)),
    empty: NO_CALLS,
  };
}

/** The Top 10 tables: users and accounts only for those who see them. */
function topTables(report: ProviderUsageReport, rankBy: Metric): ReportTable[] {
  const label = metricName(METRICS, rankBy);
  const by = label.toLowerCase();
  const top = (title: string, csvName: string, header: string, rows: NamedUsage<ProviderUsageTotals>[]) =>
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
    top(gettext("Top 10 sources by %(metric)s"), "top-sources", gettext("Source"), sourceRows(report)),
    top(gettext("Top 10 days by %(metric)s"), "top-days", gettext("Day"), dayRows(report.periods, report.granularity)),
  );
  return tables;
}

/** The provider's name for a project or workspace, or what stands in for the default one. */
export function projectName(projectId: string): string {
  if (projectId) return projectId;
  return gettext("(default)");
}

/** The name of one of the provider's own API keys: its name, else its redacted form, else its id. */
export function billedApiKeyName(apiKey: { keyId: string; name: string; hint: string }): string {
  if (apiKey.name) return apiKey.name;
  if (apiKey.hint) return apiKey.hint;
  if (apiKey.keyId) return apiKey.keyId;
  return gettext("No API key");
}

/**
 * The name of the Secret that holds a Provider's admin API key, with which Smarter reads the provider's billing, e.g.
 * "openai_admin_api_key". See smarter.apps.backoffice.provider.billing.admin_api_key_secret_name in the Smarter backend.
 */
export function adminApiKeySecretName(providerName: string): string {
  return `${providerName.toLowerCase()}_admin_api_key`;
}

/**
 * Why the provider's billing isn't shown, as the user should read it, or null when it is: e.g. which Secret to create
 * for a provider whose admin API key Smarter doesn't have.
 */
export function billingNotice(billing: ProviderBilling, providerName: string): string | null {
  if (billing.status === "not_configured") {
    return interpolate(
      gettext(
        "Create the Secret %(secret)s, with the provider's admin API key, to compare what Smarter recorded with what the provider billed.",
      ),
      { secret: adminApiKeySecretName(providerName) },
    );
  }
  if (billing.status === "unsupported") {
    return gettext("Smarter can't read this provider's usage and cost API, so there is no billing to compare with.");
  }
  if (billing.status === "error") {
    const error = billing.message || gettext("no reason given");
    return interpolate(gettext("The provider's billing could not be read: %(error)s"), { error });
  }
  return null;
}

const NOTHING_BILLED = gettext("The provider billed nothing in this range.");

/** The provider's billing as tables: by day, by line of its invoice, by project, and by its own API keys. */
function billingTables(billing: ProviderBilling): ReportTable[] {
  const costColumn: ReportColumn = { header: gettext("Billed"), csvHeader: "cost_usd", numeric: true };
  const days: ReportTable = {
    title: gettext("Billed by day"),
    csvName: "billed-by-day",
    columns: [{ header: gettext("Day"), csvHeader: "day" }, costColumn],
    rows: [],
    totals: totalsRow([costCell(billing.billedCost)]),
    empty: NOTHING_BILLED,
  };
  for (const day of billing.days) {
    days.rows.push([{ text: periodName({ start: day.day, end: day.day }, "day"), csv: day.day }, costCell(day.cost)]);
  }
  const lineItems: ReportTable = {
    title: gettext("Billed by line item"),
    csvName: "billed-by-line-item",
    columns: [{ header: gettext("Line item"), csvHeader: "line_item" }, costColumn],
    rows: [],
    totals: totalsRow([costCell(billing.billedCost)]),
    empty: NOTHING_BILLED,
  };
  for (const item of billing.lineItems) {
    lineItems.rows.push([nameCell(item.name), costCell(item.cost)]);
  }
  const projects: ReportTable = {
    title: gettext("Billed by project"),
    csvName: "billed-by-project",
    columns: [{ header: gettext("Project"), csvHeader: "project" }, costColumn],
    rows: [],
    totals: totalsRow([costCell(billing.billedCost)]),
    empty: NOTHING_BILLED,
  };
  for (const project of billing.projects) {
    projects.rows.push([{ text: projectName(project.projectId), csv: project.projectId }, costCell(project.cost)]);
  }
  const apiKeys: ReportTable = {
    title: gettext("The provider's API keys"),
    csvName: "provider-api-keys",
    columns: [
      { header: gettext("API key"), csvHeader: "name" },
      { header: gettext("Project"), csvHeader: "project" },
      { header: gettext("Used by Smarter"), csvHeader: "is_platform_key" },
      { header: gettext("Requests"), csvHeader: "requests", numeric: true },
      { header: gettext("Input tokens"), csvHeader: "input_tokens", numeric: true },
      { header: gettext("Output tokens"), csvHeader: "output_tokens", numeric: true },
    ],
    rows: [],
    totals: null,
    empty: gettext("The provider reported no usage by API key in this range."),
  };
  for (const apiKey of billing.apiKeys) {
    apiKeys.rows.push([
      nameCell(billedApiKeyName(apiKey)),
      { text: projectName(apiKey.projectId), csv: apiKey.projectId },
      { text: apiKey.isPlatformKey ? gettext("Yes, this platform's key") : "", csv: String(apiKey.isPlatformKey) },
      integerCell(apiKey.requests),
      integerCell(apiKey.inputTokens),
      integerCell(apiKey.outputTokens),
    ]);
  }
  return [days, lineItems, projects, apiKeys];
}

/** The breakdown reports: their title, CSV name, name column, and rows. */
const BREAKDOWNS: Partial<
  Record<ReportKind, [string, string, string, (report: ProviderUsageReport) => NamedUsage<ProviderUsageTotals>[]]>
> = {
  apiKey: [gettext("Usage by API key"), "usage-by-api-key", gettext("API key"), apiKeyRows],
  user: [gettext("Usage by user"), "usage-by-user", gettext("User"), userRows],
  account: [gettext("Usage by account"), "usage-by-account", gettext("Account"), accountRows],
  model: [gettext("Usage by model"), "usage-by-model", gettext("Model"), modelRows],
  source: [gettext("Usage by source"), "usage-by-source", gettext("Source"), sourceRows],
};

/**
 * The tables of a report.
 *
 * @param kind - The report.
 * @param report - The usage api's report of its query.
 * @param rankBy - The metric that the Top 10 ranks by.
 * @returns The tables, in the order the tab shows them: none for the billing of a report without it, or whose
 *   billing could not be read.
 */
export function reportTables(kind: ReportKind, report: ProviderUsageReport, rankBy: Metric = "cost"): ReportTable[] {
  if (kind === "period") return [periodTable(report)];
  if (kind === "top10") return topTables(report, rankBy);
  if (kind === "billing") {
    if (report.billing === null || report.billing.status !== "ok") return [];
    return billingTables(report.billing);
  }
  const breakdown = BREAKDOWNS[kind];
  if (!breakdown) throw new Error(`Unknown report: ${kind}`);
  const [title, csvName, header, rowsOf] = breakdown;
  return [breakdownTable(title, csvName, header, rowsOf(report), report.totals, USAGE, NO_CALLS)];
}
