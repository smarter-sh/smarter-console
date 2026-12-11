/**
 * Example data for the stories and tests of @smarter/common/reports: a usage report, as a Proxy's or a Provider's
 * usage api answers it, reduced to what the shared tab reads, with the totals of each period.
 */
import type { UsageReportBase } from "../reports";

/** The usage of a period, or of the range. */
export interface ExampleUsage {
  requests: number;
  totalTokens: number;
  cost: number;
}

/** An example usage report. */
export interface ExampleReport extends UsageReportBase {
  name: string;
  totals: ExampleUsage;
  periods: ({ start: string; end: string } & ExampleUsage)[];
}

/** Seven days, as an account admin sees them: two users, and two API keys, one of them the usage without a key. */
export function makeExampleReport(overrides: Partial<ExampleReport> = {}): ExampleReport {
  const counts = [0, 4, 10, 2, 0, 6, 8];
  return {
    name: "first_example",
    granularity: "day",
    start: "2026-12-02",
    end: "2026-12-08",
    user: null,
    apiKey: null,
    scope: "account",
    users: [
      { userProfileId: 7, username: "admin" },
      { userProfileId: 8, username: "staff" },
    ],
    apiKeys: [
      { keyId: "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b", name: "production_backend" },
      { keyId: null, name: "" },
    ],
    totals: { requests: 30, totalTokens: 4500, cost: 0.45 },
    periods: counts.map((requests, index) => {
      const day = `2026-12-0${index + 2}`;
      return { start: day, end: day, requests, totalTokens: requests * 150, cost: requests * 0.015 };
    }),
    ...overrides,
  };
}
