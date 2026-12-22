/**
 * Example data for the API key manager's stories and tests, and MSW handlers that answer its api as the Smarter
 * backend does (smarter.apps.core.drf.api.web.keys). src/contract.test.ts checks the data against the contract.
 */
import { http, HttpResponse } from "msw";

import { API_KEYS_URL } from "../components/ApiKeyManager/api";
import type {
  ApiKeyBudget,
  ApiKeyBudgetOption,
  ApiKeyCreated,
  ApiKeyItem,
  ApiKeyList,
  ApiKeyUsageDay,
} from "../contract.gen";

/** The scope of the example keys: an example Proxy's record locator. */
export const API_KEY_SCOPE = "proxy-rc2x";

/** 30 days of usage, ending 2026-06-30, with a token count for each day from tokensOf(index). */
function usageDays(tokensOf: (index: number) => number): ApiKeyUsageDay[] {
  const days: ApiKeyUsageDay[] = [];
  for (let index = 0; index < 30; index += 1) {
    const day = new Date(Date.UTC(2026, 5, 1 + index)).toISOString().slice(0, 10);
    const totalTokens = tokensOf(index);
    days.push({
      day,
      requests: totalTokens ? Math.ceil(totalTokens / 900) : 0,
      totalTokens,
      cost: totalTokens * 0.000002,
    });
  }
  return days;
}

/** A key, with its usage over the days that usage gives. */
export function makeApiKey(
  keyId: string,
  overrides: Partial<ApiKeyItem> = {},
  tokensOf = (index: number) => (index % 3) * 4000,
): ApiKeyItem {
  const days = usageDays(tokensOf);
  let requests = 0;
  let totalTokens = 0;
  let cost = 0;
  for (const day of days) {
    requests += day.requests;
    totalTokens += day.totalTokens;
    cost += day.cost;
  }
  const promptTokens = Math.round(totalTokens * 0.7);
  return {
    keyId,
    name: `key_${keyId.slice(0, 4)}`,
    description: "",
    prefix: keyId.replace(/-/g, "").slice(0, 15),
    status: "active",
    resourceScope: API_KEY_SCOPE,
    owner: "admin",
    tags: [],
    annotations: {},
    allowedNetworks: [],
    createdAt: "2026-06-01T12:00:00Z",
    expiresAt: null,
    lastUsedAt: "2026-06-30T09:15:00Z",
    canManage: true,
    usage: {
      requests,
      promptTokens,
      completionTokens: totalTokens - promptTokens,
      totalTokens,
      cost,
      days,
    },
    budgets: [],
    ...overrides,
  };
}

/** A budget attached to a key. */
export function makeBudget(id: number, overrides: Partial<ApiKeyBudget> = {}): ApiKeyBudget {
  return {
    id,
    name: `budget_${id}`,
    unit: "cost",
    period: "day",
    action: "block",
    periodicLimit: 5,
    periodicActual: 1.25,
    periodicPercent: 25,
    absoluteLimit: 0,
    absoluteActual: 3.5,
    periodEnd: "2026-07-01T00:00:00Z",
    isLocked: false,
    ...overrides,
  };
}

/** The budgets that the user may attach. */
export const budgetOptions: ApiKeyBudgetOption[] = [
  {
    id: 1,
    name: "daily_five_dollars",
    description: "$5 a day.",
    unit: "cost",
    period: "day",
    periodicLimit: 5,
    absoluteLimit: 0,
  },
  {
    id: 2,
    name: "million_tokens",
    description: "A million tokens a month.",
    unit: "tokens",
    period: "month",
    periodicLimit: 1000000,
    absoluteLimit: 0,
  },
];

/** The keys of the example scope: one in use with a budget, one over budget, one revoked, one of another user's. */
export const apiKeys: ApiKeyItem[] = [
  makeApiKey("6b1f9a52-1d1c-4c58-9b0e-1c1f2a3b4c5d", {
    name: "production_backend",
    description: "The order service's calls to OpenAI.",
    allowedNetworks: ["203.0.113.0/24", "2001:db8::/32"],
    budgets: [makeBudget(1, { name: "daily_five_dollars" })],
  }),
  makeApiKey(
    "7c2a8b63-2e2d-4d69-8c1f-2d2a3b4c5d6e",
    {
      name: "nightly_batch",
      expiresAt: "2026-09-01T00:00:00Z",
      budgets: [
        makeBudget(2, {
          name: "million_tokens",
          unit: "tokens",
          period: "month",
          periodicLimit: 1000000,
          periodicActual: 1000000,
          periodicPercent: 100,
          isLocked: true,
        }),
      ],
    },
    (index) => (index > 20 ? 90000 : 0),
  ),
  makeApiKey(
    "8d3b9c74-3f3e-4e7a-9d2a-3e3b4c5d6e7f",
    { name: "old_prototype", status: "revoked", lastUsedAt: null },
    () => 0,
  ),
  makeApiKey("9e4cad85-4a4f-4f8b-8e3b-4f4c5d6e7f8a", { name: "staff_notebook", owner: "staff", canManage: false }),
];

/** The key manager's answer for the example scope. */
export const apiKeyList: ApiKeyList = { objects: apiKeys, budgets: budgetOptions, usageDays: 30, canCreate: true };

/** A key that was just issued. */
export const createdApiKey: ApiKeyCreated = {
  apiKey: makeApiKey("af5dbe96-5b5a-4a9c-9f4c-5a5d6e7f8a9b", { name: "new_key", lastUsedAt: null }, () => 0),
  token: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
};

/** The key manager's api, which answers with list, and whose changes succeed. */
export function apiKeyHandlers(list: ApiKeyList = apiKeyList) {
  return [
    http.get(API_KEYS_URL, () => HttpResponse.json(list)),
    http.post(API_KEYS_URL, () => HttpResponse.json(createdApiKey, { status: 201 })),
    http.patch(`${API_KEYS_URL}:keyId/`, () => HttpResponse.json(list.objects[0])),
    http.delete(`${API_KEYS_URL}:keyId/`, () => HttpResponse.json({})),
    http.post(`${API_KEYS_URL}:keyId/budgets/:budgetId/`, () => HttpResponse.json(list.objects[0])),
    http.delete(`${API_KEYS_URL}:keyId/budgets/:budgetId/`, () => HttpResponse.json(list.objects[0])),
  ];
}

/** The key manager's api fails. */
export const apiKeyErrorHandlers = [
  http.get(API_KEYS_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
];
