import { footingProblems, tableCsv } from "@smarter/common/reports";
import { describe, expect, it, vi } from "vitest";

import { emptySummary, makeDetail, makeSummary } from "@/mocks/fixtures";

import { breakdownTables, chartMetrics, datedPeriods, periodsTable, summaryTable } from "./reports";

describe("the summary's table", () => {
  it("foots, and opens each guardrail by its choice", () => {
    const onSelect = vi.fn();
    const table = summaryTable(makeSummary(), onSelect);
    expect(footingProblems([table, summaryTable(emptySummary)])).toEqual([]);
    for (const row of table.rows) row[0].onSelect?.();
    expect(onSelect.mock.calls.map(([choice]) => choice)).toEqual(["1", "2", "3", "4", "deleted:old_guardrail"]);
    expect(summaryTable(makeSummary()).rows[0][0].onSelect).toBeUndefined();
  });

  it("is a CSV of counts", () => {
    const lines = tableCsv(summaryTable(makeSummary())).split("\n");
    expect(lines[0]).toBe(
      "guardrail,category,status,findings,blocked,redacted,monitored,errors,awaiting_review,last_triggered",
    );
    expect(lines[1]).toBe("mask_pii,pii,Enforcing,9,1,7,0,1,2,2026-12-10T16:45:00Z");
    expect(lines[5]).toBe("old_guardrail,,Deleted,2,2,0,0,0,1,2026-11-20T08:00:00Z");
    expect(lines[6]).toBe("total,,,15,3,7,4,1,3,");
  });
});

describe("a detail's tables", () => {
  it("foot, by day and by week", () => {
    for (const granularity of ["day", "week"] as const) {
      const report = makeDetail({ granularity });
      expect(footingProblems([periodsTable(report), ...breakdownTables(report)])).toEqual([]);
    }
  });

  it("end a day on itself, and a week on its Sunday, across a year's end", () => {
    const [period] = makeDetail().periods;
    const periods = [{ ...period, start: "2026-12-28" }];
    expect(datedPeriods(makeDetail({ periods }))[0].end).toBe("2026-12-28");
    expect(datedPeriods(makeDetail({ periods, granularity: "week" }))[0].end).toBe("2027-01-03");
  });

  it("filter by a source, but not a deleted one", () => {
    const onSelectSource = vi.fn();
    const sources = breakdownTables(makeDetail(), onSelectSource)[1];
    expect(sources.rows.map((row) => row[0].text)).toEqual([
      "support_bot (LLMClient)",
      "campus_proxy (Proxy)",
      "(deleted)",
    ]);
    sources.rows[1][0].onSelect?.();
    expect(onSelectSource).toHaveBeenCalledWith({ kind: "proxy", id: 21, name: "campus_proxy" });
    expect(sources.rows[2][0].onSelect).toBeUndefined();
  });

  it("chart the counts that the tables have", () => {
    expect(chartMetrics().map((metric) => metric.label)).toEqual(
      periodsTable(makeDetail())
        .columns.slice(1)
        .map((column) => column.header),
    );
  });
});
