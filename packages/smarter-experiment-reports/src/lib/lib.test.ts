import { describe, expect, it } from "vitest";

import { makeEmptyReport, makeReport, makeSideBySideReport } from "@/mocks/fixtures";

import { csvUrl, reportUrl } from "./api";
import { changesText, formatPValue, modeName, variantName, verdictName } from "./labels";
import { variantTables } from "./reports";

describe("the api's urls", () => {
  it("carry the experiment and the range", () => {
    expect(reportUrl(7, { experiment: null, start: null, end: null })).toBe("/api/web/llmclient/experiments/report/7/");
    expect(reportUrl(7, { experiment: "models", start: "2026-12-01", end: "2026-12-20" })).toBe(
      "/api/web/llmclient/experiments/report/7/?experiment=models&start=2026-12-01&end=2026-12-20",
    );
    expect(csvUrl(7, { start: "2026-12-01" })).toBe("/api/web/llmclient/experiments/csv/7/?start=2026-12-01");
  });
});

describe("the labels", () => {
  it("name variants, verdicts, modes, p-values and changes", () => {
    expect(variantName("a")).toBe("a (control)");
    expect(variantName("b")).toBe("b");
    expect(verdictName("no_difference")).toBe("No significant difference");
    expect(verdictName("worse")).toBe("Worse");
    expect(verdictName("control")).toBe("");
    expect(modeName("split")).toBe("Split");
    expect(formatPValue(0.0039)).toBe("0.0039");
    expect(formatPValue(0.00001)).toBe("< 0.0001");
    expect(changesText({ defaultModel: "gpt-4o", defaultTemperature: 0.1 })).toBe(
      "defaultModel: gpt-4o; defaultTemperature: 0.1",
    );
  });
});

describe("the tables", () => {
  it("are a split test's or a side-by-side test's, or none", () => {
    const [split] = variantTables(makeReport());
    expect(split.columns.map((column) => column.csvHeader)).toContain("like_rate");
    expect(split.rows).toHaveLength(3);
    expect(split.rows[0][2].text).toBe("50");
    const [sideBySide] = variantTables(makeSideBySideReport());
    expect(sideBySide.columns.map((column) => column.csvHeader)).toContain("control_preferred");
    // the control's row shows the picks of the control's answer, and no picks of a variant's.
    expect(sideBySide.rows[0][3].text).toBe("—");
    expect(sideBySide.rows[0][4].text).toBe("5");
    expect(variantTables(makeEmptyReport())).toEqual([]);
  });
});
