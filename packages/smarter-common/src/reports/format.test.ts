import { describe, expect, it } from "vitest";

import {
  csvField,
  datedPeriods,
  formatDuration,
  formatInteger,
  formatMetric,
  formatMetricInFull,
  formatWhen,
  metricName,
  periodLabel,
  periodName,
} from "./format";

describe("reports format", () => {
  it("ends a day on itself, and a week on its Sunday, across a year's end", () => {
    const periods = [{ start: "2026-12-28", requests: 2 }];
    expect(datedPeriods(periods, "day")).toEqual([{ start: "2026-12-28", end: "2026-12-28", requests: 2 }]);
    expect(datedPeriods(periods, "week")[0].end).toBe("2027-01-03");
  });

  it("ends a month on its last day, and a year on December 31st", () => {
    expect(datedPeriods([{ start: "2028-02-01" }], "month")[0].end).toBe("2028-02-29");
    expect(datedPeriods([{ start: "2026-12-01" }], "month")[0].end).toBe("2026-12-31");
    expect(datedPeriods([{ start: "2026-01-01" }], "year")[0].end).toBe("2026-12-31");
  });

  it("formats how long something took", () => {
    expect(formatDuration(0)).toBe("0 ms");
    expect(formatDuration(840)).toBe("840 ms");
    expect(formatDuration(1240)).toBe("1.24 s");
    expect(formatDuration(30000)).toBe("30 s");
    expect(formatDuration(125000)).toBe("2 min 5 s");
    expect(formatMetric("p95Ms", 1900)).toBe("1.9 s");
    expect(formatMetricInFull("p95Ms", 1900)).toBe("1.9 s");
  });

  it("formats a share as a percentage", () => {
    expect(formatMetric("errorRate", 0.125)).toBe("12.5%");
    expect(formatMetricInFull("errorRate", 0.04)).toBe("4%");
  });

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

  it("formats when something happened, in the browser's time zone", () => {
    const when = "2026-12-08T14:15:07Z";
    expect(formatWhen(when)).toBe(
      new Date(when).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" }),
    );
  });

  it("formats counts and metrics", () => {
    expect(formatInteger(12345)).toBe("12,345");
    expect(formatMetric("cost", 1.25)).toBe("$1.25");
    expect(formatMetric("totalTokens", 12345)).toBe("12.3K");
    expect(formatMetricInFull("cost", 0.005)).toBe("$0.0050");
    expect(formatMetricInFull("requests", 12345)).toBe("12,345");
  });

  it("names a metric among its options", () => {
    const metrics = [{ value: "cost", label: "Cost" }];
    expect(metricName(metrics, "cost")).toBe("Cost");
    expect(metricName<string>(metrics, "other")).toBe("other");
  });

  it("quotes a CSV field only when it must", () => {
    expect(csvField(12)).toBe("12");
    expect(csvField("plain")).toBe("plain");
    expect(csvField('a, "b"')).toBe('"a, ""b"""');
  });
});
