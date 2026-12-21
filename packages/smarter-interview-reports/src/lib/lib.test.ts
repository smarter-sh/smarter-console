import { describe, expect, it } from "vitest";

import { makeReport } from "@/mocks/fixtures";

import { csvUrl, reportUrl, runsUrl } from "./api";
import { formatPercent, passedName, scopeNote, statusName } from "./labels";
import { modeTables, stepTables } from "./reports";

describe("the api's urls", () => {
  it("carry the range, and a page's cursor and size", () => {
    expect(reportUrl(3, { start: null, end: null })).toBe("/api/web/interview/reports/report/3/");
    expect(reportUrl(3, { start: "2026-12-01", end: "2026-12-20" })).toBe(
      "/api/web/interview/reports/report/3/?start=2026-12-01&end=2026-12-20",
    );
    expect(runsUrl(3, { start: null, end: null }, 9)).toBe("/api/web/interview/reports/runs/3/?before=9&limit=25");
    expect(csvUrl(3, { start: "2026-12-01" })).toBe("/api/web/interview/reports/csv/3/?start=2026-12-01");
  });
});

describe("the labels", () => {
  it("name statuses, scopes and results", () => {
    expect(statusName("timed_out")).toBe("Timed out");
    expect(scopeNote("llmclients")).toBe("The runs of your own LLMClients.");
    expect(scopeNote("all")).toBe("");
    expect(passedName(true)).toBe("Passed");
    expect(passedName(false)).toBe("Failed");
    expect(passedName(null)).toBe("");
    expect(formatPercent(62.5)).toBe("62.5%");
  });
});

describe("the tables", () => {
  it("count each step's answers, and leave out a step that only shows content", () => {
    const report = makeReport();
    report.steps.push({ step: "welcome", type: "content", prompt: "Hello.", answers: 0, options: [], written: 0 });
    const tables = stepTables(report);
    expect(tables.map((table) => table.csvName)).toEqual(["step-pizzas", "step-address"]);
    expect(tables[0].rows.map((row) => row[0].text)).toEqual(["Margherita", "Pepperoni"]);
    expect(tables[1].rows[0][1].csv).toBe(2);
  });

  it("have a table for each section that the mode fills in", () => {
    const report = makeReport({
      routes: [{ outcome: "billing", route: "billing", runs: 2 }],
      failures: [{ step: "exits", check: "The exits are clear.", failures: 1 }],
    });
    expect(modeTables(report).map((table) => table.csvName)).toEqual([
      "items",
      "outcomes",
      "failed-checks",
      "llmclients",
    ]);
    expect(modeTables(makeReport({ order: null, llmclients: [] }))).toEqual([]);
  });
});
