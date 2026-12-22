/**
 * Example data for this package's stories and tests: what the Django api returns. See
 * smarter.apps.backoffice.api.web.cli.reports.contract; src/contract.test.ts checks that they match it.
 */
import type { SessionContext } from "@smarter/common";

import type { CliHistoryEntry, CliHistoryPage, CliUsagePeriod, CliUsageReport } from "../contract.gen";
import { CLI_REPORTS_URL } from "../lib/api";

export const sessionContext: SessionContext = {
  ApiUrl: CLI_REPORTS_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/cli-reports",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

/** The key id of the example API key. */
export const KEY_ID = "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b";

/**
 * An account admin's usage report of a week: two users, one API key, and the commands without a key. It foots: its
 * periods and breakdowns add up to its totals.
 */
export function makeUsageReport(overrides: Partial<CliUsageReport> = {}): CliUsageReport {
  const counts = [0, 4, 10, 2, 0, 6, 8];
  const periods: CliUsagePeriod[] = counts.map((requests, index) => {
    const day = `2026-12-0${index + 2}`;
    const errors = index === 2 ? 2 : 0;
    return {
      start: day,
      end: day,
      requests,
      errors,
      users: requests ? 1 : 0,
      newUsers: index === 1 ? 1 : 0,
      apiKeys: requests ? 1 : 0,
      accounts: requests ? 1 : 0,
      anonymous: 0,
      commands: requests ? [{ command: "apply", requests, errors }] : [],
    };
  });
  return {
    granularity: "day",
    start: "2026-12-02",
    end: "2026-12-08",
    user: null,
    apiKey: null,
    command: null,
    thing: null,
    scope: "account",
    totals: { requests: 30, errors: 2, users: 2, apiKeys: 1, accounts: 1, anonymous: 0 },
    periods,
    commands: [
      { command: "apply", requests: 18, errors: 2, users: 2 },
      { command: "get", requests: 9, errors: 0, users: 1 },
      { command: "delete", requests: 3, errors: 0, users: 1 },
    ],
    kinds: [
      {
        thing: "LLMClient",
        requests: 20,
        errors: 2,
        commands: [
          { command: "apply", requests: 14, errors: 2 },
          { command: "get", requests: 6, errors: 0 },
        ],
      },
      {
        thing: "Secret",
        requests: 10,
        errors: 0,
        commands: [
          { command: "apply", requests: 4, errors: 0 },
          { command: "get", requests: 3, errors: 0 },
          { command: "delete", requests: 3, errors: 0 },
        ],
      },
    ],
    users: [
      {
        userProfileId: 7,
        username: "admin",
        requests: 20,
        errors: 2,
        firstUsedAt: "2026-12-03T09:00:00Z",
        lastUsedAt: "2026-12-08T17:30:00Z",
      },
      {
        userProfileId: 8,
        username: "staff",
        requests: 10,
        errors: 0,
        firstUsedAt: "2026-11-20T10:00:00Z",
        lastUsedAt: "2026-12-07T11:00:00Z",
      },
    ],
    apiKeys: [
      { keyId: KEY_ID, name: "ci_pipeline", requests: 24, errors: 2, lastUsedAt: "2026-12-08T17:30:00Z" },
      { keyId: null, name: "", requests: 6, errors: 0, lastUsedAt: "2026-12-07T11:00:00Z" },
    ],
    accounts: [],
    statuses: [{ status: 400, requests: 2 }],
    failures: [{ command: "apply", thing: "LLMClient", status: 400, requests: 2 }],
    resources: [
      {
        kind: "llmclient",
        id: 12,
        name: "support_bot",
        recordLocator: "llmclient-r12",
        requests: 20,
        errors: 2,
        changes: 14,
        lastUsedAt: "2026-12-08T17:30:00Z",
      },
      {
        kind: "secret",
        id: null,
        name: "",
        recordLocator: "secret-r3",
        requests: 3,
        errors: 0,
        changes: 3,
        lastUsedAt: "2026-12-05T08:00:00Z",
      },
    ],
    ...overrides,
  };
}

/**
 * A superuser's report: every account's commands, one of them anonymous. Like every fixture of a report, it foots:
 * its breakdowns add up to its totals.
 */
export function makeSuperuserReport(): CliUsageReport {
  const report = makeUsageReport({ scope: "all" });
  const [admin, staff] = report.users;
  return {
    ...report,
    totals: { ...report.totals, anonymous: 1 },
    periods: report.periods.map((period, index) => (index === 6 ? { ...period, anonymous: 1 } : period)),
    users: [
      admin,
      { ...staff, requests: 9 },
      { userProfileId: null, username: "(anonymous)", requests: 1, errors: 0, firstUsedAt: null, lastUsedAt: null },
    ],
    accounts: [
      { accountId: 1, accountNumber: "3141-5926-5359", name: "Example Corp", requests: 29, errors: 2, users: 2 },
      { accountId: null, accountNumber: "", name: "", requests: 1, errors: 0, users: 0 },
    ],
  };
}

/** A user's report of their own commands: one user, no report by user. */
export const ownUsageReport: CliUsageReport = makeUsageReport({
  scope: "own",
  users: [{ ...makeUsageReport().users[0], requests: 30, errors: 2 }],
});

/** A history entry. */
export function makeHistoryEntry(index: number, overrides: Partial<CliHistoryEntry> = {}): CliHistoryEntry {
  const failed = index % 5 === 4;
  return {
    id: `entry-${index}`,
    createdAt: new Date(Date.UTC(2026, 11, 8, 17, 30 - index)).toISOString(),
    userProfileId: 7,
    username: "admin",
    keyId: KEY_ID,
    keyName: "ci_pipeline",
    thing: "LLMClient",
    command: "apply",
    status: failed ? 400 : 200,
    targetKind: "llmclient",
    targetName: "support_bot",
    targetLocator: "llmclient-r12",
    message: failed ? "The manifest is invalid: spec.provider is required." : "LLMClient support_bot applied.",
    ...overrides,
  };
}

/** A page of the history: count entries from the offset, with the next page's cursor, or null on the last. */
export function makeHistoryPage(
  count: number,
  offset = 0,
  nextCursor: string | null = null,
  overrides: Partial<CliHistoryPage> = {},
): CliHistoryPage {
  const entries: CliHistoryEntry[] = [];
  for (let index = offset; index < offset + count; index++) {
    entries.push(makeHistoryEntry(index));
  }
  return { scope: "account", entries, nextCursor, ...overrides };
}
