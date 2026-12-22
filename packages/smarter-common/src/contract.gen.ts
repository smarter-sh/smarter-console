/**
 * The API key manager's api contract: generated from contract/api-keys.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the web console's API key manager. Generated from smarter.apps.core.drf.api.web.contract; do not edit.
 */
export interface SmarterAPIKeyManagerApiContract {
  [k: string]: unknown;
}
/**
 * A budget attached to a key, with the key's spending against it now.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyBudget".
 */
export interface ApiKeyBudget {
  /**
   * What the key has spent since the budget was attached.
   */
  absoluteActual: number;
  /**
   * The most that may be spent in total. 0 means no limit.
   */
  absoluteLimit: number;
  action: "block" | "warn";
  id: number;
  /**
   * Whether the budget blocks the key's requests now.
   */
  isLocked: boolean;
  name: string;
  period: "hour" | "day" | "week" | "month";
  /**
   * When the current period ends.
   */
  periodEnd: string;
  /**
   * What the key has spent in the current period.
   */
  periodicActual: number;
  /**
   * The most that may be spent in a period. 0 means no limit.
   */
  periodicLimit: number;
  /**
   * periodicActual as a percentage of its limit.
   */
  periodicPercent: number | null;
  /**
   * What the limits measure: cost in USD, or total tokens.
   */
  unit: "cost" | "tokens";
}
/**
 * A budget that the user may attach to a key.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyBudgetOption".
 */
export interface ApiKeyBudgetOption {
  absoluteLimit: number;
  description: string;
  id: number;
  name: string;
  period: "hour" | "day" | "week" | "month";
  periodicLimit: number;
  unit: "cost" | "tokens";
}
/**
 * The request to issue a key.
 *
 * A key expires after ``expiresInDays``, or at the end of the day ``expiresOn``, or never: a request
 * gives one of them at most.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyCreateRequest".
 */
export interface ApiKeyCreateRequest {
  /**
   * The networks, as CIDR ranges such as 203.0.113.0/24, that the key may be used from. Empty for anywhere.
   *
   * @maxItems 50
   */
  allowedNetworks?: string[];
  /**
   * The key's annotations, e.g. {"acme.com/team": "data"}.
   */
  annotations?: {
    [k: string]: string;
  };
  description?: string;
  /**
   * Days until the key expires, or null.
   */
  expiresInDays?: number | null;
  /**
   * The last day on which the key works: it expires at the end of it, UTC. Or null.
   */
  expiresOn?: string | null;
  name: string;
  /**
   * The record locator of the one resource that the key may call.
   */
  resourceScope?: string;
  /**
   * The key's tags.
   *
   * @maxItems 50
   */
  tags?: string[];
}
/**
 * A key that was just issued, with its secret token, which is never shown again.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyCreated".
 */
export interface ApiKeyCreated {
  apiKey: ApiKeyItem;
  /**
   * The key's secret token. Smarter keeps only its digest.
   */
  token: string;
}
/**
 * A Smarter API key, without its secret token.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyItem".
 */
export interface ApiKeyItem {
  /**
   * The networks, as CIDR ranges, that the key may be used from, or empty for anywhere.
   */
  allowedNetworks: string[];
  /**
   * The key's annotations: string keys and values, as in a manifest's metadata.
   */
  annotations: {
    [k: string]: string;
  };
  budgets: ApiKeyBudget[];
  /**
   * Whether the user may revoke, delete and budget the key.
   */
  canManage: boolean;
  createdAt: string | null;
  description: string;
  /**
   * When the key expires, or null for never.
   */
  expiresAt: string | null;
  /**
   * The key's public identifier.
   */
  keyId: string;
  /**
   * When the key was last used, to within a minute.
   */
  lastUsedAt: string | null;
  name: string;
  /**
   * The username of the key's owner.
   */
  owner: string;
  /**
   * The first characters of the token, to recognize the key by.
   */
  prefix: string;
  /**
   * The record locator of the one resource that the key may call, or empty for the whole api.
   */
  resourceScope: string;
  status: "active" | "revoked" | "expired";
  /**
   * The key's tags, e.g. to group the keys of one team or client.
   */
  tags: string[];
  usage: ApiKeyUsage;
}
/**
 * A key's usage over the manager's window of days, with one entry per day, oldest first.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyUsage".
 */
export interface ApiKeyUsage {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  days: ApiKeyUsageDay[];
  promptTokens: number;
  requests: number;
  totalTokens: number;
}
/**
 * A key's usage on one day.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyUsageDay".
 */
export interface ApiKeyUsageDay {
  /**
   * The cost of the tokens, in USD.
   */
  cost: number;
  day: string;
  /**
   * The requests that the key was charged for.
   */
  requests: number;
  totalTokens: number;
}
/**
 * The manager's keys, and the budgets that the user may attach to them.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyList".
 */
export interface ApiKeyList {
  budgets: ApiKeyBudgetOption[];
  /**
   * Whether the user may issue a key here.
   */
  canCreate: boolean;
  objects: ApiKeyItem[];
  /**
   * The days that each key's usage covers, ending today.
   */
  usageDays: number;
}
/**
 * The request to revoke a key, or to activate it again, or to change the networks it may be used from.
 *
 * This interface was referenced by `SmarterAPIKeyManagerApiContract`'s JSON-Schema
 * via the `definition` "ApiKeyUpdateRequest".
 */
export interface ApiKeyUpdateRequest {
  /**
   * The networks, as CIDR ranges, that the key may be used from. Empty for anywhere.
   */
  allowedNetworks?: string[] | null;
  /**
   * False to revoke the key, true to activate it again.
   */
  isActive?: boolean | null;
}
