/**
 * Example data for this package's stories and tests: what the Django api returns.
 * See smarter.apps.proxy.serializers.ProxySerializer.
 */
import type { SessionContext, UserProfile } from "@smarter/common";

import type { ProxyHistoryEntry, ProxyHistoryPage, ProxyUsagePeriod, ProxyUsageReport } from "../contract.gen";
import type { Proxy } from "../lib/Types";

export const API_URL = "/api/web/proxy/listview/";

/** The base url of the clone, rename and delete apis. */
export const ACTIONS_URL = API_URL.replace(/listview\/$/, "");

export const sessionContext: SessionContext = {
  ApiUrl: API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/proxy-list",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

const USER_PROFILE: UserProfile = {
  user: { username: "admin", email: "admin@example.com" },
  account: { accountNumber: "3141-5926-5359" },
};

export function makeObject(id: number, overrides: Partial<Proxy> = {}): Proxy {
  return {
    id,
    hashedId: `hashed${id}`,
    createdAt: "2026-06-01T12:00:00Z",
    updatedAt: "2026-06-15T12:00:00Z",
    name: `example_${id}`,
    description: `An example, number ${id}.`,
    version: "1.0.0",
    tags: ["example"],
    annotations: {},
    userProfile: USER_PROFILE,
    manifestUrl: `/proxy/proxies/hashed${id}/`,
    detailUrl: `/api/web/dashboard/resource/Proxy/proxy-r${id}/`,
    canDelete: true,
    provider: 1,
    providerName: "openai",
    providerDefaultModel: "gpt-5-mini",
    providerDefaultModelToolsReasoningEffort: null,
    baseUrl: "",
    upstreamUrl: "https://api.openai.com/v1/",
    apiKeySecret: null,
    apiKeySecretName: "openai_api_key",
    authHeader: "Authorization",
    authScheme: "Bearer",
    headers: {},
    allowedPaths: [],
    timeout: 60,
    isActive: true,
    url: `/api/v1/proxy/example-${id}/`,
    customDomain: null,
    customUrl: null,
    recordLocator: `proxy-r${id}`,
    ...overrides,
  };
}

/** The objects that the user owns. The last one cannot be deleted. */
export const ownedObjects: Proxy[] = [
  makeObject(1, { name: "first_example", description: "The first example." }),
  makeObject(2, { name: "second_example", description: "The second example." }),
  makeObject(3, { name: "in_use_example", description: "An example that cannot be deleted.", canDelete: false }),
];

/** The objects that are shared with the user. */
export const sharedObjects: Proxy[] = [
  makeObject(4, {
    name: "shared_example",
    description: "An example shared with the account.",
    userProfile: {
      user: { username: "staff", email: "staff@example.com" },
      account: { accountNumber: "3141-5926-5359" },
    },
    canDelete: false,
  }),
];

/**
 * A Proxy's usage report, as an account admin sees it: seven days, two users and two API keys, one of them the
 * requests without a key. See smarter.apps.proxy.reports.usage.
 */
export function makeUsageReport(overrides: Partial<ProxyUsageReport> = {}): ProxyUsageReport {
  const counts = [0, 4, 10, 2, 0, 6, 8];
  const periods: ProxyUsagePeriod[] = counts.map((requests, index) => {
    const day = `2026-12-0${index + 2}`;
    return {
      start: day,
      end: day,
      requests,
      errors: index === 2 ? 1 : 0,
      promptTokens: requests * 100,
      completionTokens: requests * 50,
      totalTokens: requests * 150,
      cost: requests * 0.015,
    };
  });
  return {
    proxyId: 1,
    proxyName: "first_example",
    granularity: "day",
    start: "2026-12-02",
    end: "2026-12-08",
    user: null,
    apiKey: null,
    scope: "account",
    totals: {
      requests: 30,
      errors: 1,
      promptTokens: 3000,
      completionTokens: 1500,
      totalTokens: 4500,
      cost: 0.45,
    },
    periods,
    users: [
      {
        userProfileId: 7,
        username: "admin",
        requests: 20,
        errors: 1,
        promptTokens: 2000,
        completionTokens: 1000,
        totalTokens: 3000,
        cost: 0.3,
      },
      {
        userProfileId: 8,
        username: "staff",
        requests: 10,
        errors: 0,
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
        cost: 0.15,
      },
    ],
    apiKeys: [
      {
        keyId: "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b",
        name: "production_backend",
        requests: 24,
        errors: 1,
        promptTokens: 2400,
        completionTokens: 1200,
        totalTokens: 3600,
        cost: 0.36,
      },
      {
        keyId: null,
        name: "",
        requests: 6,
        errors: 0,
        promptTokens: 600,
        completionTokens: 300,
        totalTokens: 900,
        cost: 0.09,
      },
    ],
    accounts: [
      {
        accountId: 1,
        accountNumber: "3141-5926-5359",
        name: "Acme Corp",
        requests: 30,
        errors: 1,
        promptTokens: 3000,
        completionTokens: 1500,
        totalTokens: 4500,
        cost: 0.45,
      },
    ],
    models: [
      {
        model: "gpt-5-mini",
        requests: 27,
        errors: 0,
        promptTokens: 3000,
        completionTokens: 1500,
        totalTokens: 4500,
        cost: 0.45,
      },
      { model: "", requests: 3, errors: 1, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0 },
    ],
    paths: [
      {
        method: "POST",
        path: "chat/completions",
        requests: 28,
        errors: 1,
        promptTokens: 3000,
        completionTokens: 1500,
        totalTokens: 4500,
        cost: 0.45,
      },
      {
        method: "GET",
        path: "models",
        requests: 2,
        errors: 0,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        cost: 0,
      },
    ],
    statuses: [{ status: 429, requests: 1 }],
    ...overrides,
  };
}

/** A page of a Proxy's history: count requests a minute apart, newest first, the second of them a failure. */
export function makeHistoryPage(first: number, count: number, nextCursor: string | null): ProxyHistoryPage {
  const entries: ProxyHistoryEntry[] = [];
  for (let index = first; index < first + count; index++) {
    entries.push({
      id: 1000 - index,
      createdAt: new Date(Date.UTC(2026, 11, 8, 12, 30 - index)).toISOString(),
      userProfileId: 7,
      username: "admin",
      keyId: index === 0 ? "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b" : null,
      keyName: index === 0 ? "production_backend" : "",
      method: "POST",
      path: "chat/completions",
      status: index === 1 ? 429 : 200,
      model: index === 1 ? "" : "gpt-5-mini",
      promptTokens: 100,
      completionTokens: 50,
      totalTokens: 150,
      cost: 0.015,
      elapsedMs: index === 0 ? 2400 : 850,
    });
  }
  return { proxyId: 1, proxyName: "first_example", scope: "account", entries, nextCursor };
}

/** The usage report of a user who sees only their own requests. */
export const ownUsageReport: ProxyUsageReport = makeUsageReport({ scope: "own", users: [] });
