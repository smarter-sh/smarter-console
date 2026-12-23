/**
 * Example data for this package's stories and tests: what the Django api returns. See
 * smarter.apps.core.account.api.web.reports.contract; src/contract.test.ts checks that they match it. Every report foots:
 * its rows add up to its subtotals and totals.
 */
import type { SessionContext } from "@smarter/common";

import type {
  AccountChoices,
  AccountDetailReport,
  AccountSummaryReport,
  AccountUser,
  AccountUsersBand,
  AccountUsersReport,
  BudgetHistoryPeriod,
  BudgetHistoryReport,
  BudgetHistoryRow,
  ClassProgressReport,
  CredentialRow,
  CredentialsReport,
  ErrorCounts,
  ErrorsReport,
  FailedRequest,
  LatencyPeriod,
  LatencyReport,
  SlowRequest,
  StudentProgress,
  StudentProgressReport,
  UserDetailReport,
  UserUsageMonth,
} from "../contract.gen";
import { ACCOUNT_REPORTS_URL } from "../lib/api";

export const sessionContext: SessionContext = {
  ApiUrl: ACCOUNT_REPORTS_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/account-reports",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

/** A user of the user list, with their lifetime usage. */
export function makeUser(overrides: Partial<AccountUser> = {}): AccountUser {
  return {
    userProfileId: 7,
    username: "ada",
    fullName: "Ada Lovelace",
    email: "ada@example.com",
    isActive: true,
    isAccountAdmin: false,
    dateJoined: "2026-01-15T10:00:00Z",
    lastLogin: "2026-12-08T17:30:00Z",
    requests: 10,
    promptTokens: 600,
    completionTokens: 400,
    totalTokens: 1000,
    cost: 1.25,
    ...overrides,
  };
}

/** A band of an account's users, whose subtotals are its users' usage, added up. */
export function makeBand(
  accountId: number,
  companyName: string,
  users: AccountUser[],
  overrides: Partial<AccountUsersBand> = {},
): AccountUsersBand {
  const totals = { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0 };
  for (const user of users) {
    totals.requests += user.requests;
    totals.promptTokens += user.promptTokens;
    totals.completionTokens += user.completionTokens;
    totals.totalTokens += user.totalTokens;
    totals.cost += user.cost;
  }
  return {
    accountId,
    accountNumber: `1234-5678-${String(accountId).padStart(4, "0")}`,
    companyName,
    isActive: true,
    totals,
    users,
    ...overrides,
  };
}

/** The user list of a superuser: two accounts, three users, one of them inactive and never signed in. */
export function makeUsersReport(overrides: Partial<AccountUsersReport> = {}): AccountUsersReport {
  const acme = makeBand(1, "Acme University", [
    makeUser({ isAccountAdmin: true }),
    makeUser({
      userProfileId: 8,
      username: "grace",
      fullName: "Grace Hopper",
      email: "grace@example.com",
      isActive: false,
      lastLogin: null,
      requests: 0,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      cost: 0,
    }),
  ]);
  const globex = makeBand(2, "Globex Bootcamp", [
    makeUser({
      userProfileId: 9,
      username: "alan",
      fullName: "",
      email: "alan@example.com",
      requests: 4,
      promptTokens: 300,
      completionTokens: 200,
      totalTokens: 500,
      cost: 0.5,
    }),
  ]);
  return {
    scope: "all",
    account: null,
    users: 3,
    totals: { requests: 14, promptTokens: 900, completionTokens: 600, totalTokens: 1500, cost: 1.75 },
    accounts: [acme, globex],
    ...overrides,
  };
}

/** A member's user list: themselves only. */
export const ownUsersReport: AccountUsersReport = makeUsersReport({
  scope: "own",
  users: 1,
  totals: { requests: 10, promptTokens: 600, completionTokens: 400, totalTokens: 1000, cost: 1.25 },
  accounts: [makeBand(1, "Acme University", [makeUser()])],
});

/** The Account filter's suggestions. */
export const accountChoices: AccountChoices = {
  query: "",
  accounts: [
    { accountId: 1, accountNumber: "1234-5678-0001", companyName: "Acme University" },
    { accountId: 2, accountNumber: "1234-5678-0002", companyName: "Globex Bootcamp" },
  ],
};

/** A month of a user's usage. */
function month(start: string, end: string, requests: number, totalTokens: number, cost: number): UserUsageMonth {
  const promptTokens = Math.round(totalTokens * 0.6);
  return {
    start,
    end,
    requests,
    promptTokens,
    completionTokens: totalTokens - promptTokens,
    totalTokens,
    cost,
  };
}

/** A user's detail over three months, with three resources that they own, one of them an API key, without an id. */
export function makeUserDetail(overrides: Partial<UserDetailReport> = {}): UserDetailReport {
  return {
    scope: "account",
    userProfileId: 7,
    username: "ada",
    fullName: "Ada Lovelace",
    email: "ada@example.com",
    isActive: true,
    isAccountAdmin: false,
    dateJoined: "2026-01-15T10:00:00Z",
    lastLogin: "2026-12-08T17:30:00Z",
    accountId: 1,
    accountNumber: "1234-5678-0001",
    companyName: "Acme University",
    start: "2026-10-01",
    end: "2026-12-11",
    lifetime: { requests: 10, promptTokens: 600, completionTokens: 400, totalTokens: 1000, cost: 1.25 },
    totals: { requests: 6, promptTokens: 360, completionTokens: 240, totalTokens: 600, cost: 0.75 },
    months: [
      month("2026-10-01", "2026-10-31", 1, 100, 0.1),
      month("2026-11-01", "2026-11-30", 3, 300, 0.4),
      month("2026-12-01", "2026-12-11", 2, 200, 0.25),
    ],
    resources: [
      {
        kind: "LLMClient",
        resourceId: 3,
        name: "course_helper",
        createdAt: "2026-02-01T09:00:00Z",
        updatedAt: "2026-11-01T09:00:00Z",
        requests: 25,
        promptTokens: 1500,
        completionTokens: 1000,
        totalTokens: 2500,
        cost: 3.1,
      },
      {
        kind: "SmarterAuthToken",
        resourceId: null,
        name: "course_cli",
        createdAt: "2026-03-01T09:00:00Z",
        updatedAt: "2026-03-01T09:00:00Z",
        requests: 5,
        promptTokens: 300,
        completionTokens: 200,
        totalTokens: 500,
        cost: 0.6,
      },
      {
        kind: "Secret",
        resourceId: 4,
        name: "openai_key",
        createdAt: "2026-02-01T09:00:00Z",
        updatedAt: "2026-02-01T09:00:00Z",
        requests: 0,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        cost: 0,
      },
    ],
    ...overrides,
  };
}

/** The account summary of November 2026, for a superuser: two accounts, whose rows add up to the totals. */
export function makeAccountSummary(overrides: Partial<AccountSummaryReport> = {}): AccountSummaryReport {
  return {
    scope: "all",
    month: "2026-11",
    start: "2026-11-01",
    end: "2026-11-30",
    account: null,
    users: 5,
    totals: { requests: 30, promptTokens: 1800, completionTokens: 1200, totalTokens: 3000, cost: 4.5 },
    accounts: [
      {
        accountId: 1,
        accountNumber: "1234-5678-0001",
        companyName: "Acme University",
        isActive: true,
        createdAt: "2026-01-02T08:00:00Z",
        lastActivity: "2026-11-29T16:00:00Z",
        users: 3,
        requests: 20,
        promptTokens: 1200,
        completionTokens: 800,
        totalTokens: 2000,
        cost: 3,
      },
      {
        accountId: 2,
        accountNumber: "1234-5678-0002",
        companyName: "Globex Bootcamp",
        isActive: true,
        createdAt: "2026-06-10T08:00:00Z",
        lastActivity: null,
        users: 2,
        requests: 10,
        promptTokens: 600,
        completionTokens: 400,
        totalTokens: 1000,
        cost: 1.5,
      },
    ],
    ...overrides,
  };
}

/** A member's account summary: no accounts. */
export const ownAccountSummary: AccountSummaryReport = makeAccountSummary({
  scope: "own",
  users: 0,
  totals: { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0 },
  accounts: [],
});

/** An account's detail: Acme University, over the autumn, with two kinds of resource and two commands. */
export function makeAccountDetail(overrides: Partial<AccountDetailReport> = {}): AccountDetailReport {
  return {
    scope: "all",
    accountId: 1,
    accountNumber: "1234-5678-0001",
    companyName: "Acme University",
    isActive: true,
    isDefaultAccount: false,
    parent: null,
    phoneNumber: "",
    address1: "1 Campus Way",
    address2: "",
    city: "Vancouver",
    state: "BC",
    postalCode: "",
    country: "CA",
    language: "en-US",
    timezone: "America/Vancouver",
    currency: "USD",
    createdAt: "2026-01-02T08:00:00Z",
    updatedAt: "2026-03-04T08:00:00Z",
    users: 3,
    lastLogin: "2026-11-28T09:00:00Z",
    lastActivity: "2026-11-29T16:00:00Z",
    pendingDeployments: 1,
    resources: [
      { kind: "LLMClient", count: 4 },
      { kind: "Plugin", count: 0 },
      { kind: "Secret", count: 2 },
    ],
    journalEnabled: true,
    activity: [
      {
        createdAt: "2026-11-29T16:00:00Z",
        username: "ada",
        thing: "LLMClient",
        command: "prompt",
        statusCode: 200,
        totalTokens: 1053,
      },
      {
        createdAt: "2026-11-28T10:00:00Z",
        username: null,
        thing: "Secret",
        command: "apply",
        statusCode: 200,
        totalTokens: null,
      },
    ],
    start: "2026-09-01",
    end: "2026-11-30",
    lifetime: { requests: 40, promptTokens: 2400, completionTokens: 1600, totalTokens: 4000, cost: 6 },
    totals: { requests: 30, promptTokens: 1800, completionTokens: 1200, totalTokens: 3000, cost: 4.5 },
    months: [
      {
        start: "2026-09-01",
        end: "2026-09-30",
        requests: 5,
        promptTokens: 300,
        completionTokens: 200,
        totalTokens: 500,
        cost: 0.75,
      },
      {
        start: "2026-10-01",
        end: "2026-10-31",
        requests: 5,
        promptTokens: 300,
        completionTokens: 200,
        totalTokens: 500,
        cost: 0.75,
      },
      {
        start: "2026-11-01",
        end: "2026-11-30",
        requests: 20,
        promptTokens: 1200,
        completionTokens: 800,
        totalTokens: 2000,
        cost: 3,
      },
    ],
    ...overrides,
  };
}

/** A student of a class, who hasn't started. */
export function makeStudent(overrides: Partial<StudentProgress> = {}): StudentProgress {
  return {
    userProfileId: 8,
    username: "grace",
    fullName: "Grace Hopper",
    email: "grace@example.com",
    accountId: 1,
    companyName: "Acme University",
    isAccountAdmin: false,
    inOtherAccounts: false,
    status: "not_started",
    dateJoined: "2026-11-30T10:00:00Z",
    lastLogin: null,
    firstPrompt: null,
    lastActive: null,
    daysActive: 0,
    llmclients: 0,
    llmclientsDeployed: 0,
    cost: 0,
    requests: 0,
    prompts: 0,
    manifestsApplied: 0,
    rejected: 0,
    platformErrors: 0,
    ...overrides,
  };
}

/** A student who works: two days, 8 requests, 3 of them failed. */
export const activeStudent: StudentProgress = makeStudent({
  userProfileId: 7,
  username: "ada",
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  inOtherAccounts: true,
  status: "active",
  lastLogin: "2026-12-10T09:00:00Z",
  firstPrompt: "2026-12-09T15:00:00Z",
  lastActive: "2026-12-10T16:00:00Z",
  daysActive: 2,
  llmclients: 2,
  llmclientsDeployed: 1,
  cost: 0.75,
  requests: 8,
  prompts: 3,
  manifestsApplied: 2,
  rejected: 2,
  platformErrors: 1,
});

/** A class over three days, as a superuser sees it: one student who hasn't started, and one who works. */
export function makeClassProgress(overrides: Partial<ClassProgressReport> = {}): ClassProgressReport {
  const none = { requests: 0, prompts: 0, manifestsApplied: 0, rejected: 0, platformErrors: 0 };
  return {
    scope: "all",
    accountId: 1,
    accountNumber: "1234-5678-0001",
    companyName: "Acme University",
    childAccounts: 2,
    includeChildren: false,
    includeAdministrators: false,
    granularity: "day",
    start: "2026-12-09",
    end: "2026-12-11",
    earliest: "2025-12-12",
    journalEnabled: true,
    inactiveAfterDays: 7,
    totals: {
      students: 2,
      notStarted: 1,
      active: 1,
      inactive: 0,
      unknown: 0,
      prompted: 1,
      built: 1,
      deployed: 1,
      llmclients: 2,
      llmclientsDeployed: 1,
      cost: 0.75,
      requests: 8,
      prompts: 3,
      manifestsApplied: 2,
      rejected: 2,
      platformErrors: 1,
    },
    periods: [
      {
        start: "2026-12-09",
        activeStudents: 1,
        requests: 5,
        prompts: 2,
        manifestsApplied: 1,
        rejected: 2,
        platformErrors: 0,
      },
      {
        start: "2026-12-10",
        activeStudents: 1,
        requests: 3,
        prompts: 1,
        manifestsApplied: 1,
        rejected: 0,
        platformErrors: 1,
      },
      { start: "2026-12-11", activeStudents: 0, ...none },
    ],
    students: [makeStudent(), activeStudent],
    ...overrides,
  };
}

/** A student's own view of their class: only themselves. */
export const ownClassProgress: ClassProgressReport = makeClassProgress({
  scope: "own",
  childAccounts: 0,
  students: [activeStudent],
  totals: { ...makeClassProgress().totals, students: 1, notStarted: 0 },
});

/** The progress of the student who works: a deployment whose date isn't known, and two kinds of failure. */
export function makeStudentProgress(overrides: Partial<StudentProgressReport> = {}): StudentProgressReport {
  return {
    scope: "account",
    student: activeStudent,
    granularity: "day",
    start: "2026-12-09",
    end: "2026-12-11",
    earliest: "2025-12-12",
    journalEnabled: true,
    inactiveAfterDays: 7,
    milestones: [
      { milestone: "joined", reached: true, reachedAt: "2026-11-30T10:00:00Z" },
      { milestone: "first_request", reached: true, reachedAt: "2026-12-09T14:00:00Z" },
      { milestone: "first_manifest", reached: true, reachedAt: "2026-12-09T14:30:00Z" },
      { milestone: "first_prompt", reached: true, reachedAt: "2026-12-09T15:00:00Z" },
      { milestone: "first_llmclient", reached: true, reachedAt: "2026-12-09T14:30:00Z" },
      { milestone: "first_deployment", reached: true, reachedAt: null },
    ],
    periods: makeClassProgress().periods.map((period) => ({
      start: period.start,
      requests: period.requests,
      prompts: period.prompts,
      manifestsApplied: period.manifestsApplied,
      rejected: period.rejected,
      platformErrors: period.platformErrors,
    })),
    failures: [
      { thing: "LLMClient", command: "apply", statusCode: 400, requests: 2 },
      { thing: "Proxy", command: "passthrough", statusCode: 429, requests: 1 },
    ],
    resources: makeUserDetail().resources,
    ...overrides,
  };
}

/** A budget's billing periods: their beginnings, and what was spent in each, against a limit. */
function makePeriods(starts: string[], actuals: number[], limit: number | null): BudgetHistoryPeriod[] {
  return starts.map((start, index) => {
    const actual = actuals[index];
    return {
      start,
      actual,
      percent: limit === null ? null : (actual / limit) * 100,
      isOver: limit !== null && actual >= limit,
    };
  });
}

/** A budget that is attached to a user: $10 per month, over it now, which blocks them. */
export function makeBudgetRow(overrides: Partial<BudgetHistoryRow> = {}): BudgetHistoryRow {
  const periods = makePeriods(
    ["2026-10-01T00:00:00Z", "2026-11-01T00:00:00Z", "2026-12-01T00:00:00Z"],
    [4, 11, 12.5],
    10,
  );
  return {
    constraintId: 1,
    budgetId: 1,
    budgetName: "monthly_ten_dollars",
    resourceKind: "UserProfile",
    resourceName: "ada",
    period: "month",
    unit: "cost",
    action: "block",
    startDate: "2026-10-03T09:00:00Z",
    expiresAt: null,
    isActive: true,
    isExpired: false,
    isLocked: true,
    periodicLimit: 10,
    periodicActual: 12.5,
    periodicPercent: 125,
    absoluteLimit: 100,
    absoluteActual: 27.5,
    absolutePercent: 27.5,
    isOver: true,
    warnedAt: "2026-12-07T10:00:00Z",
    exceededAt: "2026-12-09T15:00:00Z",
    periodsOver: 2,
    periods,
    ...overrides,
  };
}

/** The budget history, as a superuser sees it: a locked user, an API key's tokens by week, and a deleted resource. */
export function makeBudgetHistory(overrides: Partial<BudgetHistoryReport> = {}): BudgetHistoryReport {
  const weekly = makeBudgetRow({
    constraintId: 2,
    budgetId: 2,
    budgetName: "weekly_tokens",
    resourceKind: "SmarterAuthToken",
    resourceName: "production_backend",
    period: "week",
    unit: "tokens",
    action: "warn",
    isLocked: false,
    periodicLimit: 40000,
    periodicActual: 12000,
    periodicPercent: 30,
    absoluteLimit: null,
    absoluteActual: null,
    absolutePercent: null,
    isOver: false,
    warnedAt: null,
    exceededAt: null,
    periodsOver: 0,
    periods: makePeriods(["2026-11-30T00:00:00Z", "2026-12-07T00:00:00Z"], [8000, 12000], 40000),
  });
  const total = makeBudgetRow({
    constraintId: 3,
    budgetId: 3,
    budgetName: "total_only",
    resourceKind: "LLMClient",
    resourceName: "",
    period: "hour",
    isActive: false,
    isLocked: false,
    isOver: false,
    periodicLimit: null,
    periodicActual: 0.5,
    periodicPercent: null,
    exceededAt: null,
    periodsOver: 0,
    periods: makePeriods(["2026-12-11T14:00:00Z"], [0.5], null),
  });
  return {
    scope: "all",
    totals: { attached: 3, overNow: 1, locked: 1, withOverruns: 1 },
    budgets: [makeBudgetRow(), weekly, total],
    ...overrides,
  };
}

/** A credential: an API key that is in use, by default. */
export function makeCredential(overrides: Partial<CredentialRow> = {}): CredentialRow {
  return {
    kind: "apikey",
    credentialId: "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b",
    name: "production_backend",
    userProfileId: 7,
    username: "ada",
    ownerIsActive: true,
    accountId: 1,
    companyName: "Acme University",
    createdAt: "2026-06-01T10:00:00Z",
    lastUsedAt: "2026-12-11T08:00:00Z",
    expiresAt: null,
    usedBy: null,
    status: "ok",
    ...overrides,
  };
}

/** The credentials, as a superuser sees them: an expired Secret, a key that nobody used, and one in use. */
export function makeCredentials(overrides: Partial<CredentialsReport> = {}): CredentialsReport {
  return {
    scope: "all",
    expiringWithinDays: 30,
    idleAfterDays: 90,
    totals: { secrets: 1, apiKeys: 2, expired: 1, expiring: 0, inactive: 0, neverUsed: 1, idle: 0, ok: 1 },
    credentials: [
      makeCredential({
        kind: "secret",
        credentialId: "12",
        name: "example_api_key",
        expiresAt: "2026-12-01T00:00:00Z",
        usedBy: 2,
        status: "expired",
      }),
      makeCredential({
        credentialId: "9a1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b",
        name: "old_laptop",
        userProfileId: 8,
        username: "grace",
        ownerIsActive: false,
        lastUsedAt: null,
        status: "never_used",
      }),
      makeCredential(),
    ],
    ...overrides,
  };
}

/** The first days of the latency report's week. */
const LATENCY_DAYS = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"];

/** The days of the latency report: the first has no requests, and the last had the slowest. */
function makeLatencyPeriods(): LatencyPeriod[] {
  return LATENCY_DAYS.map((start, index) => ({
    start,
    requests: index * 10,
    errors: index === 4 ? 2 : 0,
    untimed: index === 1 ? 5 : 0,
    medianMs: index === 0 ? null : 800 + index * 100,
    p95Ms: index === 0 ? null : 2000 + index * 1000,
    p99Ms: index === 0 ? null : 3000 + index * 1500,
  }));
}

/** One of the slowest requests: a prompt that an LLMClient answered, by default. */
export function makeSlowRequest(overrides: Partial<SlowRequest> = {}): SlowRequest {
  return {
    key: "1f7e0c2d9a8b4c5d6e7f1f7e0c2d9a8b4c5d6e7f1f7e0c2d9a8b4c5d6e7f1234",
    createdAt: "2026-12-11T14:15:07Z",
    durationMs: 9000,
    statusCode: 200,
    thing: "LLMClient",
    command: "prompt",
    resourceKind: "llmclient",
    resourceName: "stackademy_sql",
    model: "gpt-6-luna",
    username: "ada",
    ...overrides,
  };
}

/** The latency of 100 prompts, as a superuser sees it: 2 that failed, and 5 whose time isn't known. */
export function makeLatency(overrides: Partial<LatencyReport> = {}): LatencyReport {
  const client = { requests: 80, errors: 1, untimed: 5, medianMs: 1200, p95Ms: 6000, p99Ms: 9000 };
  const proxy = { requests: 19, errors: 0, untimed: 0, medianMs: 450, p95Ms: 900, p99Ms: 950 };
  const refused = { requests: 1, errors: 1, untimed: 0, medianMs: null, p95Ms: null, p99Ms: null };
  return {
    scope: "all",
    kind: "prompts",
    granularity: "day",
    start: "2026-12-07",
    end: "2026-12-11",
    earliest: "2025-12-13",
    journalEnabled: true,
    totals: { requests: 100, errors: 2, untimed: 5, medianMs: 1100, p95Ms: 5500, p99Ms: 9000 },
    periods: makeLatencyPeriods(),
    resources: [
      { kind: "llmclient", resourceId: 4, name: "stackademy_sql", ...client },
      { kind: "proxy", resourceId: 2, name: "classroom", ...proxy },
      { kind: "llmclient", resourceId: null, name: "", ...refused },
    ],
    commands: [],
    models: [
      { model: "gpt-6-luna", provider: "openai", ...client },
      { model: "claude-haiku", provider: "anthropic", ...proxy },
      { model: "", provider: "", ...refused },
    ],
    slowest: [
      makeSlowRequest({ key: "ffee0c2d9a8b4c5d6e7f", durationMs: 125000, statusCode: 504, model: "", username: "" }),
      makeSlowRequest(),
      makeSlowRequest({ key: "0c2d9a8b4c5d6e7f1f7e", durationMs: 850, thing: "Proxy", resourceName: "" }),
    ],
    ...overrides,
  };
}

/** The latency of the commands, as the api answers for them. */
export function makeCommandLatency(): LatencyReport {
  const totals = { requests: 100, errors: 2, untimed: 5, medianMs: 24, p95Ms: 310, p99Ms: 900 };
  return makeLatency({
    kind: "commands",
    totals,
    resources: [{ kind: "", resourceId: null, name: "", ...totals }],
    commands: [{ thing: "Guardrail", command: "apply", ...totals }],
    models: [],
    slowest: [
      makeSlowRequest({ durationMs: 900, thing: "Guardrail", command: "apply", resourceKind: "", resourceName: "" }),
    ],
  });
}

/** No requests, and no errors. */
export const noErrorCounts: ErrorCounts = { requests: 0, errors: 0, signIn: 0, limits: 0, rejected: 0, server: 0 };

/** The errors of 200 requests, as a superuser sees them: 20 that failed, 4 of which nobody signed in for. */
export function makeErrors(overrides: Partial<ErrorsReport> = {}): ErrorsReport {
  const yesterday: ErrorCounts = { requests: 50, errors: 5, signIn: 1, limits: 1, rejected: 3, server: 0 };
  const today: ErrorCounts = { requests: 150, errors: 15, signIn: 3, limits: 1, rejected: 5, server: 6 };
  const ada: ErrorCounts = { requests: 100, errors: 16, signIn: 0, limits: 2, rejected: 8, server: 6 };
  const nobody: ErrorCounts = { requests: 4, errors: 4, signIn: 4, limits: 0, rejected: 0, server: 0 };
  return {
    scope: "all",
    kind: "all",
    granularity: "day",
    start: "2026-12-09",
    end: "2026-12-11",
    earliest: "2025-12-13",
    journalEnabled: true,
    totals: { requests: 200, errors: 20, signIn: 4, limits: 2, rejected: 8, server: 6 },
    periods: [
      { start: "2026-12-09", ...noErrorCounts },
      { start: "2026-12-10", ...yesterday },
      { start: "2026-12-11", ...today },
    ],
    commands: [
      {
        thing: "Guardrail",
        command: "apply",
        statuses: [
          { statusCode: 400, errors: 8 },
          { statusCode: 500, errors: 6 },
        ],
        ...{ requests: 40, errors: 14, signIn: 0, limits: 0, rejected: 8, server: 6 },
      },
      { thing: "", command: "", statuses: [{ statusCode: 401, errors: 4 }], ...nobody },
      {
        thing: "LLMClient",
        command: "prompt",
        statuses: [{ statusCode: 429, errors: 2 }],
        ...{ requests: 60, errors: 2, signIn: 0, limits: 2, rejected: 0, server: 0 },
      },
    ],
    users: [
      { userProfileId: 7, username: "ada", ...ada },
      { userProfileId: null, username: "", ...nobody },
    ],
    accounts: [
      { accountId: 1, accountNumber: "1234-5678-9012", companyName: "Example University", users: 1, ...ada },
      { accountId: null, accountNumber: "", companyName: "", users: 0, ...nobody },
    ],
    ...overrides,
  };
}

/** A request that failed: a manifest that was refused, by default. */
export function makeFailedRequest(overrides: Partial<FailedRequest> = {}): FailedRequest {
  return {
    key: "1f7e0c2d9a8b4c5d6e7f1f7e0c2d9a8b4c5d6e7f1f7e0c2d9a8b4c5d6e7f1234",
    createdAt: "2026-12-11T14:15:07Z",
    userProfileId: 7,
    username: "ada",
    thing: "Guardrail",
    command: "apply",
    resourceKind: "guardrail",
    resourceName: "pii_input",
    statusCode: 400,
    errorClass: "SAMValidationError",
    message: "spec.strategy is required",
    ...overrides,
  };
}

/** Four failed requests, the newest first: one without a message, and one that nobody signed in for. */
export function makeFailedRequests(): FailedRequest[] {
  return [
    makeFailedRequest(),
    makeFailedRequest({ key: "2a7e0c2d9a8b", statusCode: 500, errorClass: "ValueError", message: "" }),
    makeFailedRequest({
      key: "3b7e0c2d9a8b",
      userProfileId: null,
      username: "",
      thing: "",
      command: "",
      resourceKind: "",
      resourceName: "",
      statusCode: 401,
      errorClass: "SmarterTokenAuthenticationError",
      message: "Invalid token",
    }),
    makeFailedRequest({
      key: "4c7e0c2d9a8b",
      thing: "LLMClient",
      command: "prompt",
      resourceKind: "llmclient",
      resourceName: "",
      statusCode: 429,
      errorClass: "",
      message: "Too many requests",
    }),
  ];
}
