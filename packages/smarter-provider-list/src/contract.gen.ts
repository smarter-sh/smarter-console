/**
 * A Provider's usage report api contract: generated from contract/provider-usage.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of a Provider's usage reports, and of the Model costs reports. Generated from smarter.apps.backoffice.provider.api.web.reports.usage_contract; do not edit.
 */
export interface SmarterProviderUsageApiContract {
  [k: string]: unknown;
}
/**
 * One model's report that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ModelCostDetailQuery".
 */
export interface ModelCostDetailQuery {
  /**
   * The range's last day. By default, today.
   */
  end?: string | null;
  granularity?: "day" | "week" | "month" | "year";
  /**
   * The model's name, as its calls were charged.
   */
  model: string;
  /**
   * The Provider's id.
   */
  provider: number;
  /**
   * The range's first day. By default, from the granularity.
   */
  start?: string | null;
}
/**
 * One model's usage over a range: its price, its totals and periods, and who used it, each the costliest first.
 *
 * It counts the calls whose charges are kept, for as long as their journal entries are.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ModelCostDetailReport".
 */
export interface ModelCostDetailReport {
  accounts: ProviderUsageAccount[];
  end: string;
  granularity: "day" | "week" | "month" | "year";
  model: string;
  periods: ProviderUsagePeriod[];
  /**
   * Its price now, or null if it has none.
   */
  price: ModelPrice | null;
  /**
   * Where a superuser sets the LLM prices, or null for others.
   */
  pricesUrl: string | null;
  providerId: number;
  providerName: string;
  scope: "all" | "account" | "own";
  sources: ProviderUsageSource[];
  start: string;
  totals: ProviderUsageTotals;
  users: ProviderUsageUser[];
}
/**
 * One account's usage over the report's range.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageAccount".
 */
export interface ProviderUsageAccount {
  /**
   * The account's id, or null for the calls that no account can be named for.
   */
  accountId: number | null;
  /**
   * The account's number, or empty for the unattributed calls.
   */
  accountNumber: string;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The account's company name; '(not attributed)' for the calls that no account can be named for, those of deleted accounts and those that weren't journaled, so that the accounts add up to the report's totals.
   */
  name: string;
  promptTokens: number;
  /**
   * The calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedRequests: number;
}
/**
 * The usage of one day, week, month or year.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsagePeriod".
 */
export interface ProviderUsagePeriod {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The period's last day.
   */
  end: string;
  promptTokens: number;
  /**
   * The calls.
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
  unpricedRequests: number;
}
/**
 * A model's price now, in USD per million tokens.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ModelPrice".
 */
export interface ModelPrice {
  /**
   * When it was last checked against its page, or null.
   */
  checkedAt: string | null;
  /**
   * The price of prompt tokens, or null if it has only one.
   */
  inputPrice: number | null;
  /**
   * The model that it is the price of: a dated release may have its base model's.
   */
  model: string;
  /**
   * The price of completion tokens, or null if it has only one.
   */
  outputPrice: number | null;
  /**
   * The blended price, for calls whose tokens aren't split.
   */
  price: number;
  source: "catalog" | "llm" | "human";
  /**
   * The provider's page that publishes the price, or empty.
   */
  sourceUrl: string;
}
/**
 * The usage of one LLMClient, Proxy or Guardrail over the report's range: the calls that it made.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageSource".
 */
export interface ProviderUsageSource {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The LLMClient's, Proxy's or Guardrail's name, or empty if it was deleted; '(not attributed)' for the calls that no source can be named for, e.g. those that weren't journaled, so that the sources add up to the report's totals.
   */
  name: string;
  promptTokens: number;
  /**
   * The calls.
   */
  requests: number;
  /**
   * The kind of the source, or null for the calls that no source can be named for.
   */
  source: ("llmclient" | "proxy" | "guardrail") | null;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedRequests: number;
}
/**
 * The usage of a set of calls to the Provider.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageTotals".
 */
export interface ProviderUsageTotals {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  promptTokens: number;
  /**
   * The calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedRequests: number;
}
/**
 * One user's usage over the report's range.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageUser".
 */
export interface ProviderUsageUser {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  promptTokens: number;
  /**
   * The calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedRequests: number;
  /**
   * The user's profile id, or null if it was deleted, or the calls can't be attributed.
   */
  userProfileId: number | null;
  /**
   * The user's username; empty if the user was deleted; '(not attributed)' for the calls that no user can be named for, e.g. calls that weren't journaled, so that the users add up to the report's totals.
   */
  username: string;
}
/**
 * One model of one Provider, and its usage over the report's range.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ModelCostRow".
 */
export interface ModelCostRow {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The cost of a million of its priced tokens, on average, in USD, or null if none was priced.
   */
  costPerMillion: number | null;
  /**
   * Whether the model has a price now, for its next call.
   */
  isPriced: boolean;
  /**
   * Its latest call of the range, or null.
   */
  lastCalledAt: string | null;
  /**
   * The model's name, as its calls were charged, or empty if none was recorded; '(not attributed)' for the calls that no model can be named for, so that the rows add up to the report's totals.
   */
  model: string;
  promptTokens: number;
  /**
   * The Provider's id, or null if it was deleted, or for the unattributed calls.
   */
  providerId: number | null;
  /**
   * The Provider's name, or empty if providerId is null.
   */
  providerName: string;
  /**
   * The calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedRequests: number;
}
/**
 * The Model costs report that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ModelCostsQuery".
 */
export interface ModelCostsQuery {
  /**
   * The range's last day. By default, today.
   */
  end?: string | null;
  granularity?: "day" | "week" | "month" | "year";
  /**
   * The range's first day. By default, from the granularity.
   */
  start?: string | null;
}
/**
 * What each model of every Provider cost over a range, the costliest first, with the range's periods and totals.
 *
 * As a Provider's report, a superuser's counts every call that Smarter ever charged; anyone else's, the journaled
 * calls that they may see. The calls that no model can be named for are one '(not attributed)' row.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ModelCostsReport".
 */
export interface ModelCostsReport {
  end: string;
  granularity: "day" | "week" | "month" | "year";
  models: ModelCostRow[];
  periods: ProviderUsagePeriod[];
  /**
   * Where a superuser sets the LLM prices, or null for others.
   */
  pricesUrl: string | null;
  scope: "all" | "account" | "own";
  start: string;
  totals: ProviderUsageTotals;
}
/**
 * One of the provider's own API keys, and its usage over the range, from the provider's usage api.
 *
 * Every key of the provider's organization is listed, not only Smarter's, so that usage from outside Smarter, e.g.
 * a developer's key, can be found.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderBilledApiKey".
 */
export interface ProviderBilledApiKey {
  /**
   * The provider's redacted form of the key, e.g. 'sk-abc...wxyz', or empty.
   */
  hint: string;
  inputTokens: number;
  /**
   * Whether it is the key that this Smarter platform sends with its requests (production_api_key).
   */
  isPlatformKey: boolean;
  /**
   * The provider's id of the key, or empty for usage without one.
   */
  keyId: string;
  /**
   * The key's name at the provider, or empty if it could not be read.
   */
  name: string;
  outputTokens: number;
  /**
   * The key's project or workspace, or empty.
   */
  projectId: string;
  /**
   * The model requests that the provider counted, or 0 if it counts none.
   */
  requests: number;
}
/**
 * What the provider billed for one day, in UTC.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderBilledDay".
 */
export interface ProviderBilledDay {
  /**
   * In USD.
   */
  cost: number;
  day: string;
}
/**
 * What the provider billed for one line of its invoice over the range, e.g. a model's input tokens.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderBilledLineItem".
 */
export interface ProviderBilledLineItem {
  /**
   * In USD.
   */
  cost: number;
  /**
   * The provider's name for the line, e.g. 'gpt-6-luna, input'.
   */
  name: string;
}
/**
 * What the provider billed to one of its projects (OpenAI) or workspaces (Anthropic) over the range.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderBilledProject".
 */
export interface ProviderBilledProject {
  /**
   * In USD.
   */
  cost: number;
  /**
   * The provider's id of the project or workspace, or empty for the default.
   */
  projectId: string;
}
/**
 * What the provider itself billed over the report's range, and how it compares with what Smarter recorded.
 *
 * ``billedCost`` is the provider's whole organization: every key, every project, Smarter's and others'.
 * ``recordedCost`` is every call that Smarter recorded to this Provider, for every account, whatever the report's
 * filters. ``unrecordedCost``, their difference, is what was billed for usage that didn't go through this platform
 * (or that Smarter couldn't price). A provider reports its costs some hours late, so the last day may be incomplete.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderBilling".
 */
export interface ProviderBilling {
  /**
   * The most tokens first.
   */
  apiKeys: ProviderBilledApiKey[];
  /**
   * In USD.
   */
  billedCost: number;
  /**
   * Oldest first.
   */
  days: ProviderBilledDay[];
  /**
   * When the provider's api was read, or null.
   */
  fetchedAt: string | null;
  /**
   * Costliest first.
   */
  lineItems: ProviderBilledLineItem[];
  /**
   * Why the billing could not be read, or empty.
   */
  message: string;
  /**
   * Costliest first.
   */
  projects: ProviderBilledProject[];
  /**
   * In USD.
   */
  recordedCost: number;
  status: "ok" | "not_configured" | "unsupported" | "error";
  /**
   * billedCost minus recordedCost, in USD.
   */
  unrecordedCost: number;
  /**
   * Whose billing api was read, e.g. 'openai', or empty.
   */
  vendor: string;
}
/**
 * One Smarter API key's usage over the report's range.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageApiKey".
 */
export interface ProviderUsageApiKey {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The key's public identifier, or null for the calls that no key can be named for.
   */
  keyId: string | null;
  /**
   * The key's name; '(not attributed)' for the calls that no key can be named for, those without a key and those that weren't journaled, so that the keys add up to the report's totals.
   */
  name: string;
  promptTokens: number;
  /**
   * The calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedRequests: number;
}
/**
 * One LLM model's usage over the report's range.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageLlmModel".
 */
export interface ProviderUsageLlmModel {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The model that answered, or empty if the provider named none; '(not attributed)' for the calls that no model can be named for, so that the models add up to the report's totals.
   */
  model: string;
  promptTokens: number;
  /**
   * The calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * The calls whose model has no LLM price, and whose cost is therefore 0.
   */
  unpricedRequests: number;
}
/**
 * The report that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageQuery".
 */
export interface ProviderUsageQuery {
  /**
   * Only the calls of the API key with this key id, or 'none' for those without one.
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
   * Only the calls of the user with this profile id.
   */
  user?: number | null;
}
/**
 * A Provider's usage report: its totals, one row per period, oldest first, and the usage of each user, API key,.
 *
 * account, model and source, and, for a superuser, the provider's own billing.
 *
 * A superuser's unfiltered totals and periods count every call that Smarter charged to the Provider, journaled or
 * not. Every breakdown, and every other report, counts the journaled calls only, whose charges name their user,
 * account, key and source, for as long as the journal keeps them.
 *
 * periods, totals, accounts, models and sources are filtered by both user and apiKey. users is filtered by apiKey
 * only, and apiKeys by user only, so that each lists every choice that the other filter leaves. Each breakdown is
 * costliest first. billing is null unless the user is a superuser.
 *
 * This interface was referenced by `SmarterProviderUsageApiContract`'s JSON-Schema
 * via the `definition` "ProviderUsageReport".
 */
export interface ProviderUsageReport {
  accounts: ProviderUsageAccount[];
  apiKey: string | null;
  apiKeys: ProviderUsageApiKey[];
  billing: ProviderBilling | null;
  end: string;
  granularity: "day" | "week" | "month" | "year";
  models: ProviderUsageLlmModel[];
  periods: ProviderUsagePeriod[];
  providerId: number;
  providerName: string;
  scope: "all" | "account" | "own";
  sources: ProviderUsageSource[];
  start: string;
  totals: ProviderUsageTotals;
  user: number | null;
  users: ProviderUsageUser[];
}
