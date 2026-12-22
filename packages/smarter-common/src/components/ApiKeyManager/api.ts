/**
 * The API key manager's api: smarter.apps.core.drf.api.web.keys in the Smarter backend. Its requests and responses are
 * the contract's types (src/contract.gen.ts).
 *
 * - GET keys/, with ?scope=<record locator> or ?key=<key id>: the keys, their usage and budgets, and the budgets
 *   that the user may attach.
 * - POST keys/: issue a key. The answer holds its secret token, which is never shown again.
 * - PATCH keys/<key id>/: revoke a key, or activate it again, or change the networks it may be used from. DELETE keys/<key id>/: delete it.
 * - POST and DELETE keys/<key id>/budgets/<budget id>/: attach a budget to a key, or detach it.
 */
import fetchDjangoUrl, { deleteDjangoUrl, getDjangoUrl, jsonAnswer, patchDjangoUrl } from "../../lib/django";
import type { SessionContext } from "../../lib/Types";
import type { ApiKeyCreateRequest, ApiKeyCreated, ApiKeyList } from "../../contract.gen";

/** The url of the key manager's api. */
export const API_KEYS_URL = "/api/web/authtoken/keys/";

/** Which keys a manager shows: those scoped to one resource, or one key. Neither shows every key. */
export interface ApiKeyFilter {
  /** The record locator of the resource whose keys to show, e.g. proxy-rc2x. */
  scope?: string;
  /** The key id of the one key to show. */
  keyId?: string;
}

/** The url of the key list, with its filter. */
export function keysUrl(filter: ApiKeyFilter): string {
  const params = new URLSearchParams();
  if (filter.scope) params.set("scope", filter.scope);
  if (filter.keyId) params.set("key", filter.keyId);
  const query = params.toString();
  return query ? `${API_KEYS_URL}?${query}` : API_KEYS_URL;
}

/** The url of one key. */
export function keyUrl(keyId: string): string {
  return `${API_KEYS_URL}${keyId}/`;
}

/** The url of one budget of one key. */
export function keyBudgetUrl(keyId: string, budgetId: number): string {
  return `${API_KEYS_URL}${keyId}/budgets/${budgetId}/`;
}

/** The keys of a filter. */
export async function fetchApiKeys(
  sessionContext: SessionContext,
  filter: ApiKeyFilter,
  signal?: AbortSignal,
): Promise<ApiKeyList> {
  const response = await getDjangoUrl(sessionContext, keysUrl(filter), signal);
  return jsonAnswer<ApiKeyList>(response);
}

/** Issue a key. */
export async function createApiKey(
  sessionContext: SessionContext,
  request: ApiKeyCreateRequest,
): Promise<ApiKeyCreated> {
  const response = await fetchDjangoUrl(sessionContext, API_KEYS_URL, JSON.stringify(request));
  return jsonAnswer<ApiKeyCreated>(response);
}

/** Revoke a key, or activate it again. */
export async function setApiKeyActive(sessionContext: SessionContext, keyId: string, isActive: boolean): Promise<void> {
  const response = await patchDjangoUrl(sessionContext, keyUrl(keyId), JSON.stringify({ isActive }));
  await jsonAnswer<object>(response);
}

/** Change the networks, as CIDR ranges, that a key may be used from: empty for anywhere. */
export async function setApiKeyNetworks(
  sessionContext: SessionContext,
  keyId: string,
  allowedNetworks: string[],
): Promise<void> {
  const response = await patchDjangoUrl(sessionContext, keyUrl(keyId), JSON.stringify({ allowedNetworks }));
  await jsonAnswer<object>(response);
}

/** Delete a key. */
export async function deleteApiKey(sessionContext: SessionContext, keyId: string): Promise<void> {
  const response = await deleteDjangoUrl(sessionContext, keyUrl(keyId));
  await jsonAnswer<object>(response);
}

/** Attach a budget to a key. */
export async function attachBudget(sessionContext: SessionContext, keyId: string, budgetId: number): Promise<void> {
  const response = await fetchDjangoUrl(sessionContext, keyBudgetUrl(keyId, budgetId), JSON.stringify({}));
  await jsonAnswer<object>(response);
}

/** Detach a budget from a key. */
export async function detachBudget(sessionContext: SessionContext, keyId: string, budgetId: number): Promise<void> {
  const response = await deleteDjangoUrl(sessionContext, keyBudgetUrl(keyId, budgetId));
  await jsonAnswer<object>(response);
}
