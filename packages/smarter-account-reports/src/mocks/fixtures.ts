/**
 * Example data for this package's stories and tests: what the Django api returns. See
 * smarter.apps.account.api.web.reports.contract; src/contract.test.ts checks that they match it. Every report foots:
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
  ClassProgressReport,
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
