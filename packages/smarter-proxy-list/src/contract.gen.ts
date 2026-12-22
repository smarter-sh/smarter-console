/**
 * A Proxy's usage report api contract: generated from contract/proxy-usage.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of a Proxy's usage reports. Generated from smarter.apps.backoffice.proxy.api.web.reports.usage_contract; do not edit.
 */
export interface SmarterProxyUsageApiContract {
  [k: string]: unknown;
}
/**
 * One request that the Proxy forwarded, refused or could not forward.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyHistoryEntry".
 */
export interface ProxyHistoryEntry {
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
   * How long the request took, in milliseconds.
   */
  elapsedMs: number;
  /**
   * The key of the request's journal entry.
   */
  id: string;
  /**
   * The API key's public identifier, or null for none.
   */
  keyId: string | null;
  keyName: string;
  method: string;
  /**
   * The model that answered, or empty.
   */
  model: string;
  /**
   * The path, relative to the Proxy's base URL.
   */
  path: string;
  promptTokens: number;
  /**
   * The provider's HTTP status, or the Proxy's own error status.
   */
  status: number;
  totalTokens: number;
  /**
   * The caller's profile id, or null if it was deleted.
   */
  userProfileId: number | null;
  username: string;
}
/**
 * A page of a Proxy's history: its requests, newest first, as the user may see them.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyHistoryPage".
 */
export interface ProxyHistoryPage {
  entries: ProxyHistoryEntry[];
  /**
   * The before of the next page, or null after the last.
   */
  nextCursor: string | null;
  proxyId: number;
  proxyName: string;
  scope: "all" | "account" | "own";
}
/**
 * The page of a Proxy's history that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyHistoryQuery".
 */
export interface ProxyHistoryQuery {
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
 * One account's usage over the report's range.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageAccount".
 */
export interface ProxyUsageAccount {
  /**
   * The account's id, or null for the usage that no account can be named for.
   */
  accountId: number | null;
  /**
   * The account's number, or empty for the unattributed usage.
   */
  accountNumber: string;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  /**
   * The requests that failed: an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * The account's company name; '(not attributed)' for the usage that no account can be named for: anonymous requests, deleted accounts and tokens that weren't journaled, so that the accounts add up to the totals.
   */
  name: string;
  promptTokens: number;
  requests: number;
  totalTokens: number;
}
/**
 * One Smarter API key's usage over the report's range.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageApiKey".
 */
export interface ProxyUsageApiKey {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  /**
   * The requests that failed: an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * The key's public identifier, or null for the usage that no key can be named for.
   */
  keyId: string | null;
  /**
   * The key's name; '(not attributed)' for the usage that no key can be named for, requests without a key and tokens that weren't journaled, so that the keys add up to the totals.
   */
  name: string;
  promptTokens: number;
  requests: number;
  totalTokens: number;
}
/**
 * One LLM model's usage over the report's range.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageLlmModel".
 */
export interface ProxyUsageLlmModel {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  /**
   * The requests that failed: an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * The model that answered, or empty for requests that no model answered; '(not attributed)' for the tokens that no model can be named for, so that the models' tokens and cost add up to the totals. A model's requests are its calls, so they don't.
   */
  model: string;
  promptTokens: number;
  requests: number;
  totalTokens: number;
}
/**
 * The usage of one day, week, month or year.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsagePeriod".
 */
export interface ProxyUsagePeriod {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  /**
   * The period's last day.
   */
  end: string;
  /**
   * The requests that failed: an HTTP status of 400 or more.
   */
  errors: number;
  promptTokens: number;
  requests: number;
  /**
   * The period's first day.
   */
  start: string;
  totalTokens: number;
}
/**
 * The report that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageQuery".
 */
export interface ProxyUsageQuery {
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
 * A Proxy's usage report: its totals, one row per period, oldest first, the usage of each user, API key, account.
 *
 * and model, and the failed requests of each status.
 *
 * A superuser's unfiltered tokens and costs count every charge that the Proxy ever had, journaled or not. Every
 * breakdown, and every other report, counts the journaled requests only. A model's requests are its LLM calls,
 * the guardrails' included, and it has no errors.
 *
 * periods, totals, accounts, models and statuses are filtered by both user and apiKey. users is filtered by
 * apiKey only, and apiKeys by user only, so that each lists every choice that the other filter leaves. Each
 * breakdown is costliest first; statuses are the most frequent first.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageReport".
 */
export interface ProxyUsageReport {
  accounts: ProxyUsageAccount[];
  apiKey: string | null;
  apiKeys: ProxyUsageApiKey[];
  end: string;
  granularity: "day" | "week" | "month" | "year";
  models: ProxyUsageLlmModel[];
  periods: ProxyUsagePeriod[];
  proxyId: number;
  proxyName: string;
  scope: "all" | "account" | "own";
  start: string;
  statuses: ProxyUsageStatus[];
  totals: ProxyUsageTotals;
  user: number | null;
  users: ProxyUsageUser[];
}
/**
 * The requests that failed with one HTTP status over the report's range.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageStatus".
 */
export interface ProxyUsageStatus {
  requests: number;
  /**
   * The provider's HTTP status, or the Proxy's own, e.g. 402 for a budget.
   */
  status: number;
}
/**
 * The usage of a set of requests.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageTotals".
 */
export interface ProxyUsageTotals {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  /**
   * The requests that failed: an HTTP status of 400 or more.
   */
  errors: number;
  promptTokens: number;
  requests: number;
  totalTokens: number;
}
/**
 * One user's usage over the report's range.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageUser".
 */
export interface ProxyUsageUser {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  /**
   * The requests that failed: an HTTP status of 400 or more.
   */
  errors: number;
  promptTokens: number;
  requests: number;
  totalTokens: number;
  /**
   * The user's profile id, or null for the usage that no user can be named for.
   */
  userProfileId: number | null;
  /**
   * The user's username; '(not attributed)' for the usage that no user can be named for: anonymous requests, deleted users and tokens that weren't journaled, so that the users add up to the totals.
   */
  username: string;
}
