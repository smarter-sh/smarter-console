/**
 * A Proxy's usage report api contract: generated from contract/proxy-usage.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of a Proxy's usage reports. Generated from smarter.apps.proxy.api.web.reports.usage_contract; do not edit.
 */
export interface SmarterProxyUsageApiContract {
  [k: string]: unknown;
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
   * The key's public identifier, or null for requests without a key.
   */
  keyId: string | null;
  /**
   * The key's name, or empty for requests without a key.
   */
  name: string;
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
 * A Proxy's usage report: its totals, one row per period, oldest first, and the usage of each user and each API key.
 *
 * periods and totals are filtered by both user and apiKey. users is filtered by apiKey only, and apiKeys by user
 * only, so that each lists every choice that the other filter leaves.
 *
 * This interface was referenced by `SmarterProxyUsageApiContract`'s JSON-Schema
 * via the `definition` "ProxyUsageReport".
 */
export interface ProxyUsageReport {
  apiKey: string | null;
  apiKeys: ProxyUsageApiKey[];
  end: string;
  granularity: "day" | "week" | "month" | "year";
  periods: ProxyUsagePeriod[];
  proxyId: number;
  proxyName: string;
  scope: "all" | "account" | "own";
  start: string;
  totals: ProxyUsageTotals;
  user: number | null;
  users: ProxyUsageUser[];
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
   * The user's profile id, or null if it was deleted.
   */
  userProfileId: number | null;
  username: string;
}
