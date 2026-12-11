import { describe, expect, it } from "vitest";

import { chartTitle, periodChartRows, tooltipLabel, tooltipValue } from "./charts";

describe("reports charts", () => {
  it("titles a chart by its metric and granularity", () => {
    expect(chartTitle("Cost", "day")).toBe("Cost per day");
    expect(chartTitle("Tokens", "week")).toBe("Tokens per week");
    expect(chartTitle("Requests", "month")).toBe("Requests per month");
    expect(chartTitle("Errors", "year")).toBe("Errors per year");
  });

  it("makes a bar of each period", () => {
    const rows = periodChartRows([{ start: "2026-12-08", end: "2026-12-08", cost: 1.5 }], "day", (day) => day.cost);
    expect(rows).toEqual([{ label: "Dec 8", name: "Dec 8, 2026", value: 1.5 }]);
  });

  it("names the hovered bar, and its value in full", () => {
    expect(tooltipLabel([{ payload: { name: "Dec 8, 2026" } }])).toBe("Dec 8, 2026");
    expect(tooltipLabel([])).toBe("");
    expect(tooltipLabel(undefined)).toBe("");
    expect(tooltipValue("cost", "Cost", 1.25)).toEqual(["$1.25", "Cost"]);
    expect(tooltipValue("requests", "Requests", 12345)).toEqual(["12,345", "Requests"]);
    expect(tooltipValue("requests", "Requests", "n/a")).toEqual(["n/a", "Requests"]);
    expect(tooltipValue("requests", "Requests", undefined)).toEqual(["", "Requests"]);
  });
});
