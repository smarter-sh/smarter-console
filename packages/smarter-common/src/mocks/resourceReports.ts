/**
 * Example data and MSW handlers of the resource usage reports (@smarter/common/reports' ResourceReports,
 * ResourceHistory and ResourceSummary), for the tests and stories of this package, and of the list packages that show
 * them: an LLMClient's, API key's, Custom Domain's, LLM tool's, Extension's, MCPClient's, Vectorsearch's or
 * Vectorstore's Reports and History tabs, and their lists' usage summaries.
 *
 *     import { resourceReportHandlers } from "@test/resourceReports";
 *     server.use(...listHandlers(), resourceDetailHandler(), ...resourceReportHandlers("llmclient"));
 *
 * Every response matches the backend's contract (contract/resource-usage.schema.json): see
 * src/reports/resource/contract.test.ts.
 */
import { http, HttpResponse } from "msw";

import { RESOURCE_REPORT_URLS, type ResourceReportKind } from "../reports/resource/api";
import type {
  ResourceHistoryEntry,
  ResourceHistoryPage,
  ResourceSummaryRow,
  ResourceUsageReport,
  ResourceUsageSummary,
  ResourceUsageTotals,
} from "../reports/resource/contract.gen";

/** The breakdowns of each kind, as the backend's report kinds declare them (smarter.lib.reports.engine.usage). */
const ALL: ResourceUsageReport["breakdowns"] = [
  "users",
  "apiKeys",
  "accounts",
  "models",
  "providers",
  "sources",
  "tools",
  "commands",
  "statuses",
];
const TOOL: ResourceUsageReport["breakdowns"] = [
  "users",
  "apiKeys",
  "accounts",
  "models",
  "providers",
  "sources",
  "statuses",
];
export const KIND_BREAKDOWNS: Record<ResourceReportKind, ResourceUsageReport["breakdowns"]> = {
  llmclient: ALL,
  customdomain: ALL,
  apikey: ["models", "providers", "sources", "tools", "commands", "statuses"],
  llmtool: TOOL,
  extension: TOOL,
  mcpclient: TOOL,
  vectorsearch: TOOL,
  vectorstore: TOOL,
};

/** A usage, from its requests: each costs 2 calls of 150 tokens, at $0.0075 a call, and one in ten fails. */
export function makeTotals(requests: number, overrides: Partial<ResourceUsageTotals> = {}): ResourceUsageTotals {
  const calls = requests * 2;
  return {
    requests,
    errors: Math.floor(requests / 10),
    calls,
    promptTokens: calls * 100,
    completionTokens: calls * 50,
    totalTokens: calls * 150,
    cost: Math.round(calls * 0.0075 * 10000) / 10000,
    unpricedCalls: 0,
    ...overrides,
  };
}

/** Seven days of a resource's usage, as an account admin sees them, with every breakdown of its kind. */
export function makeResourceUsageReport(
  kind: ResourceReportKind = "llmclient",
  overrides: Partial<ResourceUsageReport> = {},
): ResourceUsageReport {
  const counts = [0, 4, 10, 2, 0, 6, 8];
  return {
    kind,
    resourceId: "12",
    resourceName: "support_bot",
    granularity: "day",
    start: "2026-12-02",
    end: "2026-12-08",
    user: null,
    apiKey: null,
    scope: "account",
    breakdowns: KIND_BREAKDOWNS[kind],
    totals: makeTotals(30, { unpricedCalls: 2 }),
    // like the api's, every breakdown foots: its rows add up to the totals, 3 errors and 2 unpriced calls included.
    periods: counts.map((requests, index) => {
      const day = `2026-12-0${index + 2}`;
      const errors = [0, 0, 2, 0, 0, 0, 1][index];
      const unpricedCalls = index === 2 ? 2 : 0;
      return { start: day, end: day, ...makeTotals(requests, { errors, unpricedCalls }) };
    }),
    users: [
      { userProfileId: 7, username: "admin", ...makeTotals(20, { unpricedCalls: 2 }) },
      { userProfileId: 8, username: "staff", ...makeTotals(8, { errors: 1 }) },
      { userProfileId: null, username: "(not attributed)", ...makeTotals(2) },
    ],
    apiKeys: [
      {
        keyId: "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b",
        name: "production_backend",
        ...makeTotals(18, { errors: 2, unpricedCalls: 2 }),
      },
      { keyId: null, name: "", ...makeTotals(12) },
    ],
    accounts: [
      { accountId: 3, accountNumber: "1234-5678-9012", name: "Example Co", ...makeTotals(30, { unpricedCalls: 2 }) },
    ],
    models: [
      { model: "gpt-4o-mini", ...makeTotals(26) },
      { model: "", ...makeTotals(4, { errors: 1, unpricedCalls: 2 }) },
    ],
    providers: [{ kind: "provider", id: 1, name: "openai", ...makeTotals(30, { unpricedCalls: 2 }) }],
    sources: [
      { kind: "llmclient", id: 12, name: "support_bot", ...makeTotals(26, { unpricedCalls: 2 }) },
      { kind: "guardrail", id: null, name: "", ...makeTotals(4, { errors: 1 }) },
    ],
    tools: [
      { kind: "pluginmeta", id: 5, name: "stackademy_sql", ...makeTotals(0, { calls: 9, totalTokens: 1350 }) },
      { kind: "mcpclient", id: 6, name: "github", ...makeTotals(0, { calls: 3, totalTokens: 450 }) },
    ],
    commands: [
      { thing: "Chat", command: "prompt", requests: 28, errors: 3 },
      { thing: "LLMClient", command: "apply", requests: 2, errors: 0 },
    ],
    statuses: [
      { status: 400, requests: 2 },
      { status: 500, requests: 1 },
    ],
    ...overrides,
  };
}

/** The same report, as a user who sees only their own requests: there is no breakdown by user or account. */
export function makeOwnResourceUsageReport(kind: ResourceReportKind = "llmclient"): ResourceUsageReport {
  return makeResourceUsageReport(kind, { scope: "own", users: [], accounts: [] });
}

/** A request of a resource's history. */
export function makeHistoryEntry(index: number, overrides: Partial<ResourceHistoryEntry> = {}): ResourceHistoryEntry {
  const failed = index % 5 === 4;
  return {
    id: index.toString(16).padStart(64, "0"),
    createdAt: `2026-12-08T14:${String(59 - (index % 60)).padStart(2, "0")}:00Z`,
    userProfileId: 7,
    username: "admin",
    keyId: index % 2 === 0 ? "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b" : null,
    keyName: index % 2 === 0 ? "production_backend" : "",
    thing: "Chat",
    command: "prompt",
    status: failed ? 500 : 200,
    targetKind: "llmclient",
    targetName: "support_bot",
    model: failed ? "" : "gpt-4o-mini",
    calls: failed ? 0 : 2,
    promptTokens: failed ? 0 : 200,
    completionTokens: failed ? 0 : 100,
    totalTokens: failed ? 0 : 300,
    cost: failed ? 0 : 0.015,
    ...overrides,
  };
}

/** A page of a resource's history, newest first: the requests from first on, and the cursor of the next page. */
export function makeHistoryPage(
  kind: ResourceReportKind = "llmclient",
  count = 3,
  first = 0,
  nextCursor: string | null = null,
  overrides: Partial<ResourceHistoryPage> = {},
): ResourceHistoryPage {
  const entries: ResourceHistoryEntry[] = [];
  for (let index = first; index < first + count; index++) {
    entries.push(makeHistoryEntry(index));
  }
  return {
    kind,
    resourceId: "12",
    resourceName: "support_bot",
    scope: "account",
    entries,
    nextCursor,
    ...overrides,
  };
}

/** A resource of a kind's summary. */
export function makeSummaryRow(
  resourceId: string,
  name: string,
  requests: number,
  lastUsedAt: string | null,
): ResourceSummaryRow {
  return { resourceId, name, lastUsedAt, ...makeTotals(requests) };
}

/** A kind's summary over the last 12 months: two resources that were used, and one that never was. */
export function makeResourceSummary(
  kind: ResourceReportKind = "llmclient",
  overrides: Partial<ResourceUsageSummary> = {},
): ResourceUsageSummary {
  const resources = [
    makeSummaryRow("12", "support_bot", 30, "2026-12-08T14:59:00Z"),
    makeSummaryRow("13", "sales_bot", 10, "2026-11-20T09:00:00Z"),
    makeSummaryRow("14", "old_bot", 0, null),
  ];
  return {
    kind,
    start: "2026-01-01",
    end: "2026-12-11",
    scope: "account",
    totals: makeTotals(40),
    resources,
    ...overrides,
  };
}

/**
 * The reports' api of a kind: the usage report, a history of one page, and the summary. Each answers any resource,
 * with the same example.
 */
export function resourceReportHandlers(
  kind: ResourceReportKind = "llmclient",
  report: ResourceUsageReport = makeResourceUsageReport(kind),
  history: ResourceHistoryPage = makeHistoryPage(kind),
  summary: ResourceUsageSummary = makeResourceSummary(kind),
) {
  const url = RESOURCE_REPORT_URLS[kind];
  return [
    http.get(`${url}usage/:resourceId/`, () => HttpResponse.json(report)),
    http.get(`${url}history/:resourceId/`, () => HttpResponse.json(history)),
    http.get(`${url}summary/`, () => HttpResponse.json(summary)),
  ];
}

/** The reports' api of a kind fails. */
export function resourceReportErrorHandlers(kind: ResourceReportKind = "llmclient") {
  const url = RESOURCE_REPORT_URLS[kind];
  const failure = () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 });
  return [
    http.get(`${url}usage/:resourceId/`, failure),
    http.get(`${url}history/:resourceId/`, failure),
    http.get(`${url}summary/`, failure),
  ];
}
