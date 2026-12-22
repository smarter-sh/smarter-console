/**
 * Example data for this package's stories and tests: what the Django api returns.
 * See smarter.apps.backoffice.llmhost.serializers.LLMHostSerializer.
 */
import type { SessionContext, UserProfile } from "@smarter/common";

import type { LLMHostReportRow, LLMHostsReport } from "../contract.gen";
import type { LLMHost } from "../lib/Types";

export const API_URL = "/api/web/llmhost/listview/";

/** The base url of the clone, rename and delete apis. */
export const ACTIONS_URL = API_URL.replace(/listview\/$/, "");

export const sessionContext: SessionContext = {
  ApiUrl: API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/llmhost-list",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

const USER_PROFILE: UserProfile = {
  user: { username: "admin", email: "admin@example.com" },
  account: { accountNumber: "3141-5926-5359" },
};

export function makeObject(id: number, overrides: Partial<LLMHost> = {}): LLMHost {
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
    manifestUrl: `/llmhost/llmhosts/hashed${id}/`,
    detailUrl: `/api/web/dashboard/resource/LLMHost/llmhost-r${id}/`,
    canDelete: true,
    ready: true,
    rfc1034CompliantName: `example-${id}`,
    baseUrl: "",
    spec: {},
    modelSource: "huggingface",
    modelRepository: "meta-llama/Llama-3.2-3B-Instruct",
    modelRevision: "main",
    modelTask: "text-generation",
    servedModelName: "llama-3.2-3b-instruct",
    license: "llama3.2",
    modelArchitecture: "LlamaForCausalLM",
    parameterCount: 3200000000,
    contextWindow: 131072,
    quantization: "bf16",
    embeddingDimensions: null,
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    supportsReasoning: false,
    inferenceEngine: "vllm",
    apiFormat: "openai_compatible",
    apiKeySecret: null,
    compute: 1,
    gpuType: "L4",
    gpuCount: 1,
    vramRequiredGb: 16,
    replicas: 1,
    costPerHour: "0.9776",
    status: "active",
    statusMessage: "",
    isActive: true,
    readyReplicas: 1,
    endpointUrl: "http://example.llmhost.svc.cluster.local:8000",
    publicUrl: "",
    healthCheckUrl: "http://example.llmhost.svc.cluster.local:8000/health",
    lastHealthCheckAt: "2026-06-20T12:00:00Z",
    lastHealthOk: true,
    deployedAt: "2026-06-10T12:00:00Z",
    ...overrides,
  };
}

/** The objects that the user owns. The last one cannot be deleted. */
export const ownedObjects: LLMHost[] = [
  makeObject(1, { name: "first_example", description: "The first example." }),
  makeObject(2, { name: "second_example", description: "The second example." }),
  makeObject(3, { name: "in_use_example", description: "An example that cannot be deleted.", canDelete: false }),
];

/** The objects that are shared with the user. */
export const sharedObjects: LLMHost[] = [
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

/** An LLMHost of the report: one that is active, by default. */
export function makeReportRow(overrides: Partial<LLMHostReportRow> = {}): LLMHostReportRow {
  return {
    llmhostId: 1,
    name: "first_example",
    username: "admin",
    companyName: "Acme Corp",
    status: "active",
    engine: "vllm",
    model: "llama-3.2-3b-instruct",
    compute: "gpu_small",
    replicas: 1,
    readyReplicas: 1,
    gpus: 1,
    gpuType: "L4",
    deployedAt: "2026-12-05T08:00:00Z",
    uptimeHours: 76.5,
    costPerHour: 0.9776,
    estimatedCost: 74.79,
    launches: 1,
    errors: 0,
    hoursDeployed: 76.5,
    hoursServing: 75.2,
    ...overrides,
  };
}

/**
 * The LLMHosts report, as a superuser sees it: one in error, one that is active, one that was never launched, two
 * computes, one of them without a price, and the events, one of them a deleted LLMHost's. See
 * smarter.apps.backoffice.llmhost.reports.hosts.
 */
export function makeLLMHostsReport(overrides: Partial<LLMHostsReport> = {}): LLMHostsReport {
  const days = ["2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08"];
  const costs = [15.6, 23.5, 23.5, 12.2];
  return {
    scope: "all",
    granularity: "day",
    start: "2026-12-05",
    end: "2026-12-08",
    totals: {
      llmhosts: 3,
      deployed: 2,
      active: 1,
      inError: 1,
      gpus: 2,
      costPerHour: 1.9552,
      launches: 3,
      errors: 2,
      computeCost: 74.8,
    },
    periods: days.map((day, index) => ({ start: day, end: day, cost: costs[index] })),
    llmhosts: [
      makeReportRow({
        llmhostId: 2,
        name: "second_example",
        status: "error",
        readyReplicas: 0,
        uptimeHours: 2,
        estimatedCost: 1.96,
        launches: 2,
        errors: 2,
        hoursDeployed: 4,
        hoursServing: 0,
      }),
      makeReportRow(),
      makeReportRow({
        llmhostId: 3,
        name: "in_use_example",
        status: "inactive",
        model: "",
        compute: null,
        readyReplicas: 0,
        gpus: 0,
        gpuType: "",
        deployedAt: null,
        uptimeHours: null,
        costPerHour: null,
        estimatedCost: null,
        launches: 0,
        hoursDeployed: 0,
        hoursServing: 0,
      }),
    ],
    computes: [
      {
        computeId: 1,
        name: "gpu_small",
        username: "admin",
        companyName: "Acme Corp",
        instanceType: "g6.xlarge",
        readyNodes: 1,
        maxNodes: 2,
        pricePerHour: 0.9776,
        llmhosts: 2,
        hoursCharged: 77,
        cost: 74.8,
      },
      {
        computeId: 2,
        name: "cpu_only",
        username: "staff",
        companyName: "Acme Corp",
        instanceType: "c7i.xlarge",
        readyNodes: 0,
        maxNodes: 1,
        pricePerHour: null,
        llmhosts: 0,
        hoursCharged: 0,
        cost: 0,
      },
    ],
    events: [
      {
        eventId: 12,
        createdAt: "2026-12-08T11:00:00Z",
        llmhostId: 2,
        name: "second_example",
        eventType: "error",
        status: "error",
        message: "The inference server isn't ready.",
      },
      {
        eventId: 11,
        createdAt: "2026-12-05T08:00:00Z",
        llmhostId: null,
        name: "old_example",
        eventType: "destroyed",
        status: "inactive",
        message: "",
      },
    ],
    eventCount: 7,
    ...overrides,
  };
}
