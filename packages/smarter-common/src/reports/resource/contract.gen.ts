/**
 * The resource usage reports' api contract: generated from contract/resource-usage.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the usage reports of LLMClients, API keys, CustomDomains, Extensions, LLM tools and MCPClients. Generated from smarter.lib.reports.engine.contract; do not edit.
 */
export interface SmarterResourceUsageApiContract {
  [k: string]: unknown;
}
/**
 * One request: a journal entry, and the calls that it was charged for.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceHistoryEntry".
 */
export interface ResourceHistoryEntry {
  /**
   * The request's LLM calls, or its calls of the tool.
   */
  calls: number;
  /**
   * The command, e.g. prompt or apply.
   */
  command: string;
  completionTokens: number;
  /**
   * In USD.
   */
  cost: number;
  /**
   * When the request ended, in UTC.
   */
  createdAt: string;
  /**
   * The key of the request's journal entry.
   */
  id: string;
  /**
   * The API key's public identifier, or null for none.
   */
  keyId: string | null;
  keyName: string;
  /**
   * The LLM model of the request's calls, or empty.
   */
  model: string;
  promptTokens: number;
  /**
   * The HTTP status of the response.
   */
  status: number;
  /**
   * The kind of the resource that the request was sent to, e.g. llmclient, or empty.
   */
  targetKind: string;
  /**
   * That resource's name, or empty.
   */
  targetName: string;
  /**
   * The kind of thing that the request was about, e.g. LLMClient.
   */
  thing: string;
  totalTokens: number;
  /**
   * The caller's profile id, or null if there is none.
   */
  userProfileId: number | null;
  username: string;
}
/**
 * A page of a resource's history, newest first.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceHistoryPage".
 */
export interface ResourceHistoryPage {
  entries: ResourceHistoryEntry[];
  kind:
    "llmclient" | "apikey" | "customdomain" | "extension" | "llmtool" | "mcpclient" | "vectorsearch" | "vectorstore";
  /**
   * The cursor of the next page, or null on the last page.
   */
  nextCursor: string | null;
  /**
   * The resource's identifier in the reports' urls: its id, or an API key's key id, or an Extension's slug.
   */
  resourceId: string;
  resourceName: string;
  scope: "all" | "account" | "own";
}
/**
 * The page of a resource's history that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceHistoryQuery".
 */
export interface ResourceHistoryQuery {
  /**
   * Only the requests of the API key with this key id, or 'none' for those without one.
   */
  apiKey?: string | null;
  /**
   * The nextCursor of the previous page, for the requests before it. By default, the newest.
   */
  before?: string | null;
  /**
   * Only the requests that failed: a status of 400 or more.
   */
  errorsOnly?: boolean;
  limit?: number;
  /**
   * Only the requests of the user with this profile id.
   */
  user?: number | null;
}
/**
 * The summary that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceSummaryQuery".
 */
export interface ResourceSummaryQuery {
  /**
   * The range's last day. By default, today.
   */
  end?: string | null;
  /**
   * Only the default range: the last 12 months.
   */
  granularity?: "day" | "week" | "month" | "year";
  /**
   * The range's first day. By default, from the granularity.
   */
  start?: string | null;
}
/**
 * One resource's usage over the summary's range.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceSummaryRow".
 */
export interface ResourceSummaryRow {
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  /**
   * When the resource was last used, in any range, as far back as the journal and the charges go; null if it never was, or not since then.
   */
  lastUsedAt: string | null;
  name: string;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  /**
   * The resource's identifier in the reports' urls: its id, or an API key's key id, or an Extension's slug.
   */
  resourceId: string;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
}
/**
 * One account's usage over the report's range.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageAccount".
 */
export interface ResourceUsageAccount {
  /**
   * The account's id, or null for the usage that no account can be named for.
   */
  accountId: number | null;
  /**
   * The account's number, or empty for the unattributed usage.
   */
  accountNumber: string;
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  /**
   * The account's company name; '(not attributed)' for the usage that no account can be named for: anonymous requests, deleted accounts and calls that weren't journaled, so that the accounts add up to the totals.
   */
  name: string;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
}
/**
 * One Smarter API key's usage over the report's range.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageApiKey".
 */
export interface ResourceUsageApiKey {
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  /**
   * The key's public identifier, or null for the usage that no key can be named for.
   */
  keyId: string | null;
  /**
   * The key's name; '(not attributed)' for the usage that no key can be named for, requests without a key and calls that weren't journaled, so that the keys add up to the totals.
   */
  name: string;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
}
/**
 * The requests of one journal command, e.g. a cli's ``apply`` of an LLMClient manifest.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageCommand".
 */
export interface ResourceUsageCommand {
  /**
   * The command, e.g. prompt, apply or get.
   */
  command: string;
  errors: number;
  requests: number;
  /**
   * The kind of thing that the request was about, e.g. LLMClient.
   */
  thing: string;
}
/**
 * One LLM model's usage over the report's range.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageLlmModel".
 */
export interface ResourceUsageLlmModel {
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  /**
   * The model that answered, or empty if the provider named none; '(not attributed)' for the calls that no model can be named for, so that the models' calls, tokens and cost add up to the totals. A request that called two models counts in both, so their requests don't.
   */
  model: string;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
}
/**
 * The usage of one day, week, month or year.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsagePeriod".
 */
export interface ResourceUsagePeriod {
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The period's last day.
   */
  end: string;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  /**
   * The period's first day.
   */
  start: string;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
}
/**
 * The report that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageQuery".
 */
export interface ResourceUsageQuery {
  /**
   * Only the requests of the API key with this key id, or 'none' for those without one.
   */
  apiKey?: string | null;
  /**
   * The range's last day. By default, today.
   */
  end?: string | null;
  granularity?: "day" | "week" | "month" | "year";
  /**
   * The range's first day. By default, from the granularity.
   */
  start?: string | null;
  /**
   * Only the requests of the user with this profile id.
   */
  user?: number | null;
}
/**
 * The usage of another resource that took part in the requests: a Provider, a source or a tool.
 *
 * A source is the LLMClient, Proxy or Guardrail that made an LLM call. A tool is a plugin, an MCPClient, an
 * Extension or a Vectorsearch that an LLM called during the requests: its ``calls`` are its own calls.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageRelated".
 */
export interface ResourceUsageRelated {
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  /**
   * The resource's id, or null if it was deleted, or for the unattributed calls.
   */
  id: number | null;
  /**
   * The resource's kind, as its record locator names it: llmclient, proxy, guardrail, provider, pluginmeta (a plugin), mcpclient, extension or vectorsearch; empty for the unattributed calls.
   */
  kind: string;
  /**
   * The resource's name, or empty if it was deleted; '(not attributed)' for the calls that no Provider or source can be named for, e.g. those that weren't journaled, so that their calls, tokens and cost add up to the totals.
   */
  name: string;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
}
/**
 * A resource's usage report: its totals, one row per period, oldest first, and its breakdowns.
 *
 * A superuser's unfiltered calls, tokens and cost count every charge that the resource ever had, journaled or not,
 * as budgets do. Everything else counts the journaled requests, for as long as the journal keeps them.
 *
 * periods, totals, and every breakdown but users and apiKeys are filtered by both user and apiKey. users is
 * filtered by apiKey only, and apiKeys by user only, so that each lists every choice that the other filter leaves.
 * Each breakdown is costliest first. ``breakdowns`` names those that apply to the resource's kind.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageReport".
 */
export interface ResourceUsageReport {
  accounts: ResourceUsageAccount[];
  apiKey: string | null;
  apiKeys: ResourceUsageApiKey[];
  breakdowns: (
    "users" | "apiKeys" | "accounts" | "models" | "providers" | "sources" | "tools" | "commands" | "statuses"
  )[];
  commands: ResourceUsageCommand[];
  end: string;
  granularity: "day" | "week" | "month" | "year";
  kind:
    "llmclient" | "apikey" | "customdomain" | "extension" | "llmtool" | "mcpclient" | "vectorsearch" | "vectorstore";
  models: ResourceUsageLlmModel[];
  periods: ResourceUsagePeriod[];
  providers: ResourceUsageRelated[];
  /**
   * The resource's identifier in the reports' urls: its id, or an API key's key id, or an Extension's slug.
   */
  resourceId: string;
  resourceName: string;
  scope: "all" | "account" | "own";
  sources: ResourceUsageRelated[];
  start: string;
  statuses: ResourceUsageStatus[];
  tools: ResourceUsageRelated[];
  totals: ResourceUsageTotals;
  user: number | null;
  users: ResourceUsageUser[];
}
/**
 * The failed requests of one HTTP status.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageStatus".
 */
export interface ResourceUsageStatus {
  requests: number;
  status: number;
}
/**
 * The usage of a set of requests.
 *
 * ``requests`` and ``errors`` are journal entries: for an LLMClient, an API key or a CustomDomain, the requests
 * that were sent to it; for a tool, the requests whose LLM called it. ``calls`` and the tokens are charges: an LLM
 * call each, a guardrail's included, or for a tool, one call of the tool, with the tokens of the LLM call that
 * called it.
 *
 * In the breakdowns that only charges know of (models, providers, sources and tools), ``requests`` counts the
 * journal entries whose keys the charges carry, and ``errors`` is 0. A guardrail's check is journaled as an entry
 * of its own, so a guardrail's calls count its checks.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageTotals".
 */
export interface ResourceUsageTotals {
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
}
/**
 * One user's usage over the report's range.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageUser".
 */
export interface ResourceUsageUser {
  /**
   * The LLM calls, or a tool's calls.
   */
  calls: number;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The requests that failed: a status of 400 or more.
   */
  errors: number;
  promptTokens: number;
  /**
   * The journaled requests.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedCalls: number;
  /**
   * The user's profile id, or null for the usage that no user can be named for.
   */
  userProfileId: number | null;
  /**
   * The user's username, or '(not attributed)' for the usage that no user can be named for: anonymous requests, calls that weren't journaled, and deleted users, so that the users add up to the totals.
   */
  username: string;
}
/**
 * The usage of every resource of a kind that the user may read, the costliest first, then the most used.
 *
 * It lists the resources that nobody used in the range too, with zeros, so that unused ones can be found.
 *
 * This interface was referenced by `SmarterResourceUsageApiContract`'s JSON-Schema
 * via the `definition` "ResourceUsageSummary".
 */
export interface ResourceUsageSummary {
  end: string;
  kind:
    "llmclient" | "apikey" | "customdomain" | "extension" | "llmtool" | "mcpclient" | "vectorsearch" | "vectorstore";
  resources: ResourceSummaryRow[];
  scope: "all" | "account" | "own";
  start: string;
  totals: ResourceUsageTotals;
}
