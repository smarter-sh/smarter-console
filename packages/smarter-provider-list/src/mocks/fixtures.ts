/**
 * Example data for this package's stories and tests: what the Django api returns.
 * See smarter.apps.backoffice.provider.serializers.ProviderSerializer.
 */
import type { SessionContext, UserProfile } from "@smarter/common";

import type {
  ModelCostDetailReport,
  ModelCostsReport,
  ProviderBilling,
  ProviderUsagePeriod,
  ProviderUsageReport,
} from "../contract.gen";
import type { Provider } from "../lib/Types";

export const API_URL = "/api/web/provider/listview/";

/** The base url of the clone, rename and delete apis. */
export const ACTIONS_URL = API_URL.replace(/listview\/$/, "");

export const sessionContext: SessionContext = {
  ApiUrl: API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/provider-list",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

const USER_PROFILE: UserProfile = {
  user: { username: "admin", email: "admin@example.com" },
  account: { accountNumber: "3141-5926-5359" },
};

export function makeObject(id: number, overrides: Partial<Provider> = {}): Provider {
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
    manifestUrl: `/provider/providers/hashed${id}/`,
    detailUrl: `/api/web/dashboard/resource/Provider/provider-r${id}/`,
    canDelete: true,
    ready: true,
    rfc1034CompliantName: `example-${id}`,
    status: "verified",
    isDefault: false,
    isActive: true,
    isVerified: true,
    isFeatured: false,
    isDeprecated: false,
    isFlagged: false,
    isSuspended: false,
    baseUrl: "https://api.example.com/v1/",
    apiKey: { id: 1, name: "example_api_key", manifestUrl: "/secret/secrets/hashed1/", ready: true },
    defaultModel: "example-model",
    connectivityTestPath: null,
    logo: null,
    websiteUrl: "https://example.com",
    ownershipRequested: null,
    contactEmail: "contact@example.com",
    contactEmailVerified: null,
    supportEmail: "support@example.com",
    supportEmailVerified: null,
    docsUrl: "https://docs.example.com",
    termsOfServiceUrl: null,
    privacyPolicyUrl: null,
    isOfficialProvider: false,
    tosAccepted: true,
    tosAcceptedAt: "2026-06-01T12:00:00Z",
    tosAcceptedBy: { username: "admin", email: "admin@example.com" },
    lastAccessed: null,
    expiresAt: null,
    ...overrides,
  };
}

/** The objects that the user owns. The last one cannot be deleted. */
export const ownedObjects: Provider[] = [
  makeObject(1, { name: "first_example", description: "The first example." }),
  makeObject(2, { name: "second_example", description: "The second example." }),
  makeObject(3, { name: "in_use_example", description: "An example that cannot be deleted.", canDelete: false }),
];

/** The objects that are shared with the user. */
export const sharedObjects: Provider[] = [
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
 * A Provider's usage report, as an account admin sees it: seven days, two users, two API keys, one of them the calls
 * without a key, two models, and a call of each kind of source. See smarter.apps.backoffice.provider.reports.usage.
 */
export function makeUsageReport(overrides: Partial<ProviderUsageReport> = {}): ProviderUsageReport {
  const counts = [0, 4, 10, 2, 0, 6, 8];
  const periods: ProviderUsagePeriod[] = counts.map((requests, index) => {
    const day = `2026-12-0${index + 2}`;
    return {
      start: day,
      end: day,
      requests,
      promptTokens: requests * 100,
      completionTokens: requests * 50,
      totalTokens: requests * 150,
      cost: requests * 0.015,
      unpricedRequests: index === 2 ? 1 : 0,
    };
  });
  return {
    providerId: 1,
    providerName: "first_example",
    granularity: "day",
    start: "2026-12-02",
    end: "2026-12-08",
    user: null,
    apiKey: null,
    scope: "account",
    totals: {
      requests: 30,
      promptTokens: 3000,
      completionTokens: 1500,
      totalTokens: 4500,
      cost: 0.45,
      unpricedRequests: 1,
    },
    periods,
    users: [
      {
        userProfileId: 7,
        username: "admin",
        requests: 20,
        promptTokens: 2000,
        completionTokens: 1000,
        totalTokens: 3000,
        cost: 0.3,
        unpricedRequests: 1,
      },
      {
        userProfileId: 8,
        username: "staff",
        requests: 10,
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
        cost: 0.15,
        unpricedRequests: 0,
      },
    ],
    apiKeys: [
      {
        keyId: "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b",
        name: "production_backend",
        requests: 24,
        promptTokens: 2400,
        completionTokens: 1200,
        totalTokens: 3600,
        cost: 0.36,
        unpricedRequests: 1,
      },
      {
        keyId: null,
        name: "",
        requests: 6,
        promptTokens: 600,
        completionTokens: 300,
        totalTokens: 900,
        cost: 0.09,
        unpricedRequests: 0,
      },
    ],
    accounts: [
      {
        accountId: 1,
        accountNumber: "3141-5926-5359",
        name: "Acme Corp",
        requests: 30,
        promptTokens: 3000,
        completionTokens: 1500,
        totalTokens: 4500,
        cost: 0.45,
        unpricedRequests: 1,
      },
    ],
    models: [
      {
        model: "gpt-5-mini",
        requests: 29,
        promptTokens: 2900,
        completionTokens: 1450,
        totalTokens: 4350,
        cost: 0.45,
        unpricedRequests: 0,
      },
      {
        model: "",
        requests: 1,
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
        cost: 0,
        unpricedRequests: 1,
      },
    ],
    sources: [
      {
        source: "llmclient",
        name: "support_bot",
        requests: 18,
        promptTokens: 1800,
        completionTokens: 900,
        totalTokens: 2700,
        cost: 0.27,
        unpricedRequests: 0,
      },
      {
        source: "proxy",
        name: "openai_passthrough",
        requests: 9,
        promptTokens: 900,
        completionTokens: 450,
        totalTokens: 1350,
        cost: 0.15,
        unpricedRequests: 1,
      },
      {
        source: "guardrail",
        name: "",
        requests: 3,
        promptTokens: 300,
        completionTokens: 150,
        totalTokens: 450,
        cost: 0.03,
        unpricedRequests: 0,
      },
    ],
    billing: null,
    ...overrides,
  };
}

/**
 * The provider's own billing over the report's range, as a superuser sees it: three days, two line items, two
 * projects, and two of the provider's API keys, the first of them the one that this platform sends.
 */
export function makeBilling(overrides: Partial<ProviderBilling> = {}): ProviderBilling {
  return {
    status: "ok",
    message: "",
    vendor: "openai",
    fetchedAt: "2026-12-08T12:00:00Z",
    billedCost: 0.75,
    recordedCost: 0.45,
    unrecordedCost: 0.3,
    days: [
      { day: "2026-12-03", cost: 0.1 },
      { day: "2026-12-04", cost: 0.4 },
      { day: "2026-12-08", cost: 0.25 },
    ],
    lineItems: [
      { name: "gpt-5-mini, input", cost: 0.5 },
      { name: "gpt-5-mini, output", cost: 0.25 },
    ],
    projects: [
      { projectId: "proj_example", cost: 0.6 },
      { projectId: "", cost: 0.15 },
    ],
    apiKeys: [
      {
        keyId: "key_example_platform",
        name: "smarter_platform",
        hint: "sk-...a1b2",
        projectId: "proj_example",
        requests: 30,
        inputTokens: 3000,
        outputTokens: 1500,
        isPlatformKey: true,
      },
      {
        keyId: "key_example_developer",
        name: "",
        hint: "sk-...c3d4",
        projectId: "",
        requests: 12,
        inputTokens: 2000,
        outputTokens: 800,
        isPlatformKey: false,
      },
    ],
    ...overrides,
  };
}

/** The usage report of a superuser: everyone's calls, and the provider's billing. */
export const superuserUsageReport: ProviderUsageReport = makeUsageReport({ scope: "all", billing: makeBilling() });

/** The usage report of a user who sees only their own calls. */
export const ownUsageReport: ProviderUsageReport = makeUsageReport({ scope: "own", users: [] });

/**
 * The Model costs report, as a superuser sees it: a model with a price, one whose calls before its price had none, one
 * without a price, one of a deleted Provider, and the calls that no model can be named for. See
 * smarter.apps.backoffice.provider.reports.model_costs.
 */
export function makeModelCosts(overrides: Partial<ModelCostsReport> = {}): ModelCostsReport {
  const { periods } = makeUsageReport();
  return {
    scope: "all",
    granularity: "day",
    start: "2026-12-02",
    end: "2026-12-08",
    totals: {
      requests: 30,
      promptTokens: 3000,
      completionTokens: 1500,
      totalTokens: 4500,
      cost: 0.45,
      unpricedRequests: 6,
    },
    periods: periods.map((period, index) => ({ ...period, unpricedRequests: index === 2 ? 6 : 0 })),
    models: [
      {
        providerId: 1,
        providerName: "first_example",
        model: "gpt-5-mini",
        requests: 16,
        promptTokens: 1600,
        completionTokens: 800,
        totalTokens: 2400,
        cost: 0.36,
        unpricedRequests: 0,
        costPerMillion: 150,
        isPriced: true,
        lastCalledAt: "2026-12-08T09:30:00Z",
      },
      {
        providerId: 1,
        providerName: "first_example",
        model: "gpt-5-mini-2026-08-07",
        requests: 6,
        promptTokens: 600,
        completionTokens: 300,
        totalTokens: 900,
        cost: 0.06,
        unpricedRequests: 2,
        costPerMillion: 0.2364,
        isPriced: true,
        lastCalledAt: "2026-12-07T09:30:00Z",
      },
      {
        providerId: null,
        providerName: "",
        model: "retired-model",
        requests: 2,
        promptTokens: 200,
        completionTokens: 100,
        totalTokens: 300,
        cost: 0.03,
        unpricedRequests: 0,
        costPerMillion: 100,
        isPriced: false,
        lastCalledAt: "2026-12-03T09:30:00Z",
      },
      {
        providerId: 2,
        providerName: "second_example",
        model: "meta-llama/llama-4",
        requests: 4,
        promptTokens: 400,
        completionTokens: 200,
        totalTokens: 600,
        cost: 0,
        unpricedRequests: 4,
        costPerMillion: null,
        isPriced: false,
        lastCalledAt: "2026-12-04T09:30:00Z",
      },
      {
        providerId: null,
        providerName: "",
        model: "(not attributed)",
        requests: 2,
        promptTokens: 200,
        completionTokens: 100,
        totalTokens: 300,
        cost: 0,
        unpricedRequests: 0,
        costPerMillion: 0,
        isPriced: false,
        lastCalledAt: null,
      },
    ],
    pricesUrl: "/admin/account/llmprices/",
    ...overrides,
  };
}

/** One model's report, as a superuser sees it: a dated release that has its base model's price. */
export function makeModelCostDetail(overrides: Partial<ModelCostDetailReport> = {}): ModelCostDetailReport {
  const { granularity, start, end, totals, periods, accounts, users, sources } = makeUsageReport();
  return {
    scope: "all",
    providerId: 1,
    providerName: "first_example",
    model: "gpt-5-mini-2026-08-07",
    granularity,
    start,
    end,
    price: {
      model: "gpt-5-mini",
      price: 0.6875,
      inputPrice: 0.25,
      outputPrice: 2,
      source: "llm",
      sourceUrl: "https://example.com/pricing",
      checkedAt: "2026-12-06T06:00:00Z",
    },
    pricesUrl: "/admin/account/llmprices/",
    totals,
    periods,
    accounts,
    users,
    sources,
    ...overrides,
  };
}
