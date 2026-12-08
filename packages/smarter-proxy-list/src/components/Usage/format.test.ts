import { describe, expect, it } from "vitest";

import { makeUsageReport } from "@/mocks/fixtures";

import {
  csvFileName,
  formatErrorRate,
  formatInteger,
  formatMetric,
  formatMetricInFull,
  periodLabel,
  periodName,
  reportCsv,
} from "./format";

describe("Usage format", () => {
  it("names a period by its granularity, in UTC", () => {
    expect(periodLabel("2026-12-08", "day")).toBe("Dec 8");
    expect(periodLabel("2026-12-07", "week")).toBe("Dec 7");
    expect(periodLabel("2026-12-01", "month")).toBe("Dec 2026");
    expect(periodLabel("2026-01-01", "year")).toBe("2026");
    expect(periodName({ start: "2026-12-08", end: "2026-12-08" }, "day")).toBe("Dec 8, 2026");
    expect(periodName({ start: "2026-12-07", end: "2026-12-13" }, "week")).toBe("Dec 7 – Dec 13, 2026");
    expect(periodName({ start: "2026-12-01", end: "2026-12-31" }, "month")).toBe("December 2026");
    expect(periodName({ start: "2026-01-01", end: "2026-12-31" }, "year")).toBe("2026");
  });

  it("formats rates, counts and metrics", () => {
    expect(formatErrorRate({ requests: 40, errors: 1 })).toBe("2.5%");
    expect(formatErrorRate({ requests: 0, errors: 0 })).toBe("–");
    expect(formatInteger(12345)).toBe("12,345");
    expect(formatMetric("cost", 1.25)).toBe("$1.25");
    expect(formatMetric("totalTokens", 12345)).toBe("12.3K");
    expect(formatMetricInFull("cost", 0.005)).toBe("$0.0050");
    expect(formatMetricInFull("requests", 12345)).toBe("12,345");
  });

  it("writes the periods as CSV, and names the file", () => {
    const report = makeUsageReport({ proxyName: "my, proxy" });
    const lines = reportCsv(report).trimEnd().split("\n");
    expect(lines[0]).toBe("start,end,requests,errors,prompt_tokens,completion_tokens,total_tokens,cost_usd");
    expect(lines).toHaveLength(report.periods.length + 1);
    expect(lines[2]).toBe("2026-12-03,2026-12-03,4,0,400,200,600,0.06");
    expect(csvFileName(report)).toBe("my, proxy-usage-day-2026-12-02-2026-12-08.csv");
  });
});
