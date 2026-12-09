import { describe, expect, it } from "vitest";

import { makeUsageReport, ownUsageReport } from "@/mocks/fixtures";

import {
  accountName,
  apiKeyName,
  canRun,
  currentBillingPeriod,
  modelName,
  REPORTS,
  reportDefinition,
  reportQuery,
  reportTables,
  tableCsv,
  tableCsvFileName,
  userName,
  whyNot,
  type ReportParameters,
} from "./reports";

const PARAMETERS: ReportParameters = {
  granularity: "week",
  start: "2026-11-01",
  end: "2026-11-30",
  user: 7,
  apiKey: "none",
  rankBy: "cost",
};

describe("reports", () => {
  it("defines each report of the menu", () => {
    expect(REPORTS.map((report) => report.kind)).toEqual([
      "period",
      "top10",
      "apiKey",
      "user",
      "account",
      "model",
      "path",
      "errors",
    ]);
    expect(() => reportDefinition("nope" as never)).toThrow("Unknown report: nope");
  });

  it("offers a report only to those who see whose requests it needs", () => {
    const user = reportDefinition("user");
    const account = reportDefinition("account");
    expect([canRun(user, "own"), canRun(user, "account"), canRun(user, "all")]).toEqual([false, true, true]);
    expect([canRun(account, "own"), canRun(account, "account"), canRun(account, "all")]).toEqual([false, false, true]);
    expect(canRun(reportDefinition("model"), "own")).toBe(true);
    expect(whyNot(user)).toBe("Only an account's admins see other users' requests.");
    expect(whyNot(account)).toBe("Only a superuser sees other accounts' requests.");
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
    expect(reportQuery("period", PARAMETERS)).toEqual({
      granularity: "week",
      start: "2026-11-01",
      end: "2026-11-30",
      user: 7,
      apiKey: "none",
    });
    expect(reportQuery("apiKey", PARAMETERS)).toEqual({
      granularity: "day",
      start: "2026-11-01",
      end: "2026-11-30",
      user: 7,
    });
    expect(reportQuery("user", PARAMETERS)).toEqual({
      granularity: "day",
      start: "2026-11-01",
      end: "2026-11-30",
      apiKey: "none",
    });
  });

  it("names users and API keys, deleted ones too", () => {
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

  it("writes the usage by period, oldest first, with the totals", () => {
    const report = makeUsageReport();
    const [table] = reportTables("period", report);
    expect(table.rows).toHaveLength(report.periods.length);
    expect(table.rows[0][0].text).toBe("Dec 2, 2026");
    expect(table.rows[table.rows.length - 1][0].text).toBe("Dec 8, 2026");
    expect(table.totals?.map((cell) => cell.text)).toEqual([
      "Total",
      "30",
      "1",
      "3.3%",
      "3,000",
      "1,500",
      "4,500",
      "$0.45",
    ]);
    const lines = tableCsv(table).trimEnd().split("\n");
    expect(lines[0]).toBe(
      "period_start,requests,errors,error_rate,prompt_tokens,completion_tokens,total_tokens,cost_usd",
    );
    // a period without requests has no error rate.
    expect(lines[1]).toBe("2026-12-02,0,0,,0,0,0,0");
    expect(lines[2]).toBe("2026-12-03,4,0,0,400,200,600,0.06");
    expect(lines[7]).toBe("2026-12-08,8,0,0,800,400,1200,0.12");
    expect(lines[lines.length - 1]).toBe("total,30,1,0.0333,3000,1500,4500,0.45");
    expect(tableCsvFileName(report, table)).toBe("first_example-usage-by-day-2026-12-02-2026-12-08.csv");
  });

  it("writes the usage by API key and by user", () => {
    const report = makeUsageReport();
    const [byKey] = reportTables("apiKey", report);
    expect(byKey.rows.map((row) => row[0].text)).toEqual(["production_backend", "No API key"]);
    expect(tableCsv(byKey).split("\n")[1]).toBe("production_backend,24,1,0.0417,2400,1200,3600,0.36");
    const [byUser] = reportTables("user", report);
    expect(byUser.rows.map((row) => row[0].text)).toEqual(["admin", "staff"]);
    expect(byUser.csvName).toBe("usage-by-user");
  });

  it("writes the usage by account, model and path", () => {
    const report = makeUsageReport();
    const [byAccount] = reportTables("account", report);
    expect(byAccount.rows.map((row) => row[0].text)).toEqual(["Acme Corp (3141-5926-5359)"]);
    const [byModel] = reportTables("model", report);
    expect(byModel.rows.map((row) => row[0].text)).toEqual(["gpt-5-mini", "(no model)"]);
    const [byPath] = reportTables("path", report);
    expect(byPath.rows.map((row) => row[0].text)).toEqual(["POST chat/completions", "GET models"]);
    expect(tableCsvFileName(report, byPath)).toBe("first_example-usage-by-path-2026-12-02-2026-12-08.csv");
    expect(() => reportTables("nope" as never, report)).toThrow("Unknown report: nope");
  });

  it("ranks the top 10 by the chosen metric, without the rows that have none of it", () => {
    const report = makeUsageReport({ scope: "all" });
    const tables = reportTables("top10", report, "requests");
    expect(tables.map((table) => table.title)).toEqual([
      "Top 10 users by requests",
      "Top 10 API keys by requests",
      "Top 10 accounts by requests",
      "Top 10 models by requests",
      "Top 10 paths by requests",
      "Top 10 days by requests",
    ]);
    const days = tables[5];
    expect(days.rows.map((row) => row[1].text)).toEqual([
      "Dec 4, 2026",
      "Dec 8, 2026",
      "Dec 7, 2026",
      "Dec 3, 2026",
      "Dec 5, 2026",
    ]);
    expect(days.rows[0][0]).toEqual({ text: "1", csv: 1 });
    expect(tableCsv(days).split("\n")[0]).toBe(
      "rank,name,requests,errors,error_rate,prompt_tokens,completion_tokens,total_tokens,cost_usd",
    );
    const byErrors = reportTables("top10", report, "errors");
    expect(byErrors[3].rows.map((row) => row[1].text)).toEqual(["(no model)"]);
    expect(byErrors[0].empty).toBe("Nothing to rank by Errors in this range.");
  });

  it("keeps the top 10 to ten rows, and to what the user sees", () => {
    const periods = makeUsageReport({ granularity: "day" }).periods;
    const many = Array.from({ length: 14 }, (_, index) => ({ ...periods[1], start: `2026-11-${10 + index}` }));
    const tables = reportTables("top10", makeUsageReport({ scope: "own", users: [], periods: many }));
    expect(tables.map((table) => table.csvName)).toEqual(["top-api-keys", "top-models", "top-paths", "top-days"]);
    expect(tables[3].rows).toHaveLength(10);
  });

  it("writes the errors by period and status, and the keys and users with errors, most first", () => {
    const tables = reportTables("errors", makeUsageReport());
    expect(tables.map((table) => table.title)).toEqual([
      "Errors by period",
      "Errors by status",
      "Errors by API key",
      "Errors by user",
    ]);
    expect(tableCsv(tables[1])).toBe("status,errors\n429,1\n");
    expect(tables[0].columns.map((column) => column.csvHeader)).toEqual([
      "period_start",
      "requests",
      "errors",
      "error_rate",
    ]);
    expect(tables[2].rows.map((row) => row[0].text)).toEqual(["production_backend"]);
    expect(tables[2].totals).toBeNull();
    expect(tables[3].rows.map((row) => row[0].text)).toEqual(["admin"]);
    expect(tableCsv(tables[2])).toBe("name,requests,errors,error_rate\nproduction_backend,24,1,0.0417\n");
  });

  it("has no errors by user for a user who sees only their own requests", () => {
    const tables = reportTables("errors", ownUsageReport);
    expect(tables.map((table) => table.title)).toEqual(["Errors by period", "Errors by status", "Errors by API key"]);
  });
});
