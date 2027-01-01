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
 * A budget that is attached to an API key, and what the key has spent against it so far.
 *
 * A budget protects the owner of a key from a program that spends too much, such as a script that calls an LLM in an
 * endless loop. The same budget can be attached to many keys, and each key is then measured separately. An
 * ``ApiKeyItem`` contains one ``ApiKeyBudget`` for each of the key's active budgets, measured when the response is
 * built.
 *
 * **Fields**
 *
 * The limits and amounts are in the budget's ``unit``: USD for ``cost``, or a number of ``tokens``. A limit of 0 means
 * that there is none.
 *
 * - ``periodicActual`` and ``periodicPercent``: the spending in the current period, which ends at ``periodEnd``. The
 *   percentage is null if there is no periodic limit.
 * - ``absoluteActual``: the spending since the budget was attached to the key.
 * - ``action``: ``block`` if reaching a limit stops the key's requests, or ``warn`` if it doesn't.
 * - ``isLocked``: whether the budget blocks the key now. The key's ``status`` is still ``active``, and it works again
 *   when the limit no longer applies, for example in the next period.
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
 * A budget that the user may attach to an API key, as the web console offers it.
 *
 * An ``ApiKeyList`` contains one for each budget that the user may read, by name. Only a superuser can create a
 * budget, so a user may have none to choose from.
 *
 * The limits are in the budget's ``unit``: USD for ``cost``, or a number of ``tokens``. A limit of 0 means that there
 * is none. ``id`` identifies the budget in the URL of the request that attaches it.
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
 * The request to issue an API key for a program.
 *
 * The key belongs to the user who sends the request.
 *
 * Only ``name`` is required. By default, the key never expires, and may call the whole Smarter API from anywhere. The
 * other fields limit the harm that a leaked key can do. For example, the key of a company's website can be limited to
 * one Proxy, to the addresses of the company's servers, and to a year.
 *
 * **Fields**
 *
 * - ``expiresInDays`` or ``expiresOn``: when the key expires, either after a number of days, or at the end of a date,
 *   UTC. A request may contain only one of them.
 * - ``resourceScope``: the record locator of the one resource that the key may call. The user must be able to see the
 *   resource.
 * - ``allowedNetworks``: the networks from which the key may be used. A single address is accepted, and becomes a
 *   network of one address.
 * - ``tags`` and ``annotations``: for organizing keys, for example by team or client. Empty and repeated tags are
 *   removed.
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
 * A new API key together with its secret token, which is shown only this once.
 *
 * It is the response, with the status ``201``, to the request that issued the key. ``token`` is what a program sends
 * in its ``Authorization`` header. Smarter stores only a digest of it, so a user who loses the token must issue
 * another key. ``apiKey`` describes the key as every later response does.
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
 * An API key as the web console shows it: which program it is for, whether it works, and what it costs.
 *
 * An API key is a password that a program uses to call Smarter as the key's owner. The user should recognize each of
 * their keys, and find those that nobody uses any more. The API returns one ``ApiKeyItem`` for each key in a list, and
 * one for a key that a request issued or changed. It never contains the secret token.
 *
 * **Fields**
 *
 * - ``keyId``: identifies the key in URLs and reports. It isn't a secret.
 * - ``prefix``: the first characters of the token, by which a person can recognize a key that they saved somewhere.
 * - ``status``: ``active``; ``revoked``, if the key was deactivated; or ``expired``, which takes precedence over
 *   ``revoked``. Only an ``active`` key authenticates.
 * - ``resourceScope``: the record locator of the one resource that the key may call, such as a Proxy's. If it is
 *   empty, the key may call the whole Smarter API with its owner's permissions.
 * - ``allowedNetworks``: the networks from which the key may be used. If it is empty, the key may be used from
 *   anywhere.
 * - ``lastUsedAt``: when the key was last used, to within a minute, or null if it never was.
 * - ``canManage``: whether the user may revoke, delete and budget the key. It is true
 *   for every key that the API returns, because a user can't see the keys that they may not manage.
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
 * What one API key consumed over the last weeks: the totals, and each day.
 *
 * It answers what a program costs, and whether anyone still uses it. Every ``ApiKeyItem`` contains one. The period
 * ends today, and its length is the ``usageDays`` of the list.
 *
 * ``days`` has one entry for each day of the period, oldest first, and the other fields are the sums of those entries.
 * ``cost`` is in USD. ``requests`` counts the charges to the key, so a request that costs nothing, such as ``smarter
 * get``, isn't in it. The ``lastUsedAt`` of the ``ApiKeyItem`` includes those requests too.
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
 * What one API key consumed on one day: its requests, its tokens and their cost.
 *
 * An ``ApiKeyUsage`` contains one for each day that it covers, from which the web console can draw a chart that shows,
 * for example, that a program used far more tokens on Tuesday than on any other day. A day on which the key wasn't
 * used is included, with zeros. ``cost`` is in USD.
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
 * The API keys that the user may see, and what the web console needs to manage them.
 *
 * It is the response to ``GET /api/web/authtoken/keys/``. ``objects`` contains the keys, newest first. The request can
 * limit them to one key, or to those that may call only one resource.
 *
 * - ``budgets``: the budgets that the user may attach to a key.
 * - ``usageDays``: the number of days that each key's ``usage`` covers, ending today.
 * - ``canCreate``: whether the user may issue a key. It is false only if the request named a resource for which the
 *   user may not issue keys.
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
 * The request to revoke an API key, to activate it again, or to change the networks from which it may be used.
 *
 * A request must contain at least one of the two fields, and a field that it omits is left unchanged.
 *
 * - ``isActive``: false revokes the key, so that the platform refuses its requests, and true activates it again. In an
 *   account for students, activating a key deletes the student's other keys in that account.
 * - ``allowedNetworks``: replaces the entire list. An empty list allows the key to be used from anywhere.
 *
 * A key's name, expiry and scope cannot be changed with this request.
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
