import { describe, expect, it } from "vitest";

import { makeExampleReport, type ExampleUsage } from "../mocks/reports";

import {
  accountName,
  apiKeyName,
  breakdownTable,
  costCell,
  currentBillingPeriod,
  dayRows,
  describeFilters,
  filterOptions,
  findReport,
  integerCell,
  modelName,
  periodRows,
  reportQuery,
  tableCsv,
  tableCsvFileName,
  topTable,
  userName,
  type ReportDefinition,
  type ReportParameters,
  type UsageColumns,
} from "./reports";

const PARAMETERS: ReportParameters = {
  granularity: "week",
  start: "2026-11-01",
  end: "2026-11-30",
  user: 7,
  apiKey: "none",
  rankBy: "cost",
};

/** A report of every kind of parameter, and one of none. */
const EVERYTHING: ReportDefinition = {
  kind: "period",
  name: "Usage by period",
  description: "",
  takesGranularity: true,
  takesUser: true,
  takesApiKey: true,
  takesRanking: false,
};
const NOTHING: ReportDefinition = {
  ...EVERYTHING,
  kind: "total",
  takesGranularity: false,
  takesUser: false,
  takesApiKey: false,
};

const USAGE: UsageColumns<ExampleUsage> = {
  columns: [
    { header: "Requests", csvHeader: "requests", numeric: true },
    { header: "Cost", csvHeader: "cost_usd", numeric: true },
  ],
  cells: (usage) => [integerCell(usage.requests), costCell(usage.cost)],
};

describe("reports", () => {
  it("finds a report's definition", () => {
    expect(findReport([EVERYTHING, NOTHING], "total")).toBe(NOTHING);
    expect(() => findReport([EVERYTHING], "nope")).toThrow("Unknown report: nope");
  });

  it("defaults to the current billing period: the calendar month, in UTC", () => {
    expect(currentBillingPeriod(new Date(Date.UTC(2026, 11, 8, 12)))).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
    expect(currentBillingPeriod(new Date(Date.UTC(2028, 1, 29)))).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(currentBillingPeriod(new Date(Date.UTC(2027, 0, 31, 23, 59)))).toEqual({
      start: "2027-01-01",
      end: "2027-01-31",
    });
  });

  it("asks only for the parameters that a report takes", () => {
    expect(reportQuery(EVERYTHING, PARAMETERS)).toEqual({
      granularity: "week",
      start: "2026-11-01",
      end: "2026-11-30",
      user: 7,
      apiKey: "none",
    });
    expect(reportQuery(NOTHING, PARAMETERS)).toEqual({ granularity: "day", start: "2026-11-01", end: "2026-11-30" });
  });

  it("names users, API keys, accounts and models, deleted ones too", () => {
    expect(userName("admin")).toBe("admin");
    expect(userName(null)).toBe("(deleted user)");
    expect(apiKeyName(null, "")).toBe("No API key");
    expect(apiKeyName("k1", "backend")).toBe("backend");
    expect(apiKeyName("k1", "")).toBe("(deleted key)");
    expect(accountName("Acme Corp", "3141")).toBe("Acme Corp (3141)");
    expect(accountName("", "3141")).toBe("3141");
    expect(modelName("gpt-5-mini")).toBe("gpt-5-mini");
    expect(modelName("")).toBe("(no model)");
  });

  it("offers the range's users and API keys as filters, and the chosen ones that it doesn't have", () => {
    const { users, apiKeys } = filterOptions(makeExampleReport(), PARAMETERS);
    expect(users.map((option) => option.label)).toEqual(["admin", "staff"]);
    expect(apiKeys).toEqual([
      { value: "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b", label: "production_backend" },
      { value: "none", label: "No API key" },
    ]);
    const deleted = makeExampleReport({ users: [{ userProfileId: null, username: "" }], apiKeys: [] });
    const chosen = filterOptions(deleted, { ...PARAMETERS, user: 99, apiKey: "gone" });
    expect(chosen.users).toEqual([{ value: 99, label: "User 99" }]);
    expect(chosen.apiKeys).toEqual([{ value: "gone", label: "gone" }]);
    expect(filterOptions(null, { ...PARAMETERS, user: null, apiKey: "none" }).apiKeys).toEqual([
      { value: "none", label: "No API key" },
    ]);
  });

  it("names a report's filters", () => {
    expect(describeFilters(makeExampleReport({ user: 8, apiKey: "none" }), EVERYTHING)).toBe(
      "User: staff · API key: No API key",
    );
    expect(describeFilters(makeExampleReport({ user: 99, apiKey: "gone", apiKeys: [] }), EVERYTHING)).toBe(
      "User: 99 · API key: gone",
    );
    expect(describeFilters(makeExampleReport({ user: 8, apiKey: "none" }), NOTHING)).toBe("");
  });

  it("writes periods, breakdowns and their CSV", () => {
    const report = makeExampleReport();
    const rows = periodRows(report.periods, report.granularity, USAGE.cells);
    expect(rows[1].map((cell) => cell.text)).toEqual(["Dec 3, 2026", "4", "$0.06"]);
    const table = breakdownTable(
      "By day",
      "by-day",
      "Day",
      dayRows(report.periods, "day"),
      report.totals,
      USAGE,
      "None.",
    );
    expect(tableCsv(table).split("\n").slice(0, 3)).toEqual([
      "name,requests,cost_usd",
      '"Dec 2, 2026",0,0',
      '"Dec 3, 2026",4,0.06',
    ]);
    expect(tableCsv(table).trimEnd().split("\n").at(-1)).toBe("total,30,0.45");
    expect(tableCsvFileName(report.name, report, table)).toBe("first_example-by-day-2026-12-02-2026-12-08.csv");
  });

  it("ranks the top 10 by a metric, without the rows that have none of it", () => {
    const report = makeExampleReport();
    const many = Array.from({ length: 14 }, (_, index) => ({ ...report.periods[1], start: `2026-11-${10 + index}` }));
    const top = topTable("Top days", "top-days", "Day", dayRows(many, "day"), "requests", "Requests", USAGE);
    expect(top.rows).toHaveLength(10);
    expect(top.rows[0][0]).toEqual({ text: "1", csv: 1 });
    const ranked = topTable(
      "Top days",
      "top-days",
      "Day",
      dayRows(report.periods, "day"),
      "requests",
      "Requests",
      USAGE,
    );
    expect(ranked.rows.map((row) => row[1].text)).toEqual([
      "Dec 4, 2026",
      "Dec 8, 2026",
      "Dec 7, 2026",
      "Dec 3, 2026",
      "Dec 5, 2026",
    ]);
    expect(tableCsv(ranked).split("\n")[0]).toBe("rank,name,requests,cost_usd");
    const none = topTable("Top days", "top-days", "Day", [], "cost", "Cost", USAGE);
    expect(none.empty).toBe("Nothing to rank by Cost in this range.");
  });
});
