import { describe, expect, it } from "vitest";

import { KIND_BREAKDOWNS, makeOwnResourceUsageReport, makeResourceUsageReport } from "../../mocks/resourceReports";
import { footingProblems } from "../reports";
import type { ResourceReportKind } from "./api";

import {
  isResourceReportOffered,
  relatedName,
  RESOURCE_REPORTS,
  resourceReportDefinition,
  resourceReportTables,
  resourceUserName,
  whyNotResourceReport,
} from "./reports";

/** The tables' rows' first cells after the rank, or the name: the rows' names. */
function names(rows: { text: string }[][], column = 0): string[] {
  return rows.map((row) => row[column].text);
}

describe("the menu", () => {
  it("offers usage by period and the Top 10 at once, and a breakdown once the report says it applies", () => {
    const period = resourceReportDefinition("period");
    const tools = resourceReportDefinition("tools");
    expect(isResourceReportOffered(period, null)).toBe(true);
    expect(isResourceReportOffered(tools, null)).toBe(false);
    expect(isResourceReportOffered(tools, makeResourceUsageReport("llmclient"))).toBe(true);
    // a tool's reports have no breakdown by tool.
    expect(isResourceReportOffered(tools, makeResourceUsageReport("llmtool"))).toBe(false);
  });

  it("explains the reports that a user may not run", () => {
    const users = resourceReportDefinition("users");
    const accounts = resourceReportDefinition("accounts");
    expect(whyNotResourceReport(users, "own")).toMatch(/admins/);
    expect(whyNotResourceReport(users, "account")).toBeNull();
    expect(whyNotResourceReport(accounts, "account")).toMatch(/superuser/);
    expect(whyNotResourceReport(accounts, "all")).toBeNull();
    expect(whyNotResourceReport(resourceReportDefinition("models"), "own")).toBeNull();
  });

  it("filters each breakdown as the api does", () => {
    expect(resourceReportDefinition("users")).toMatchObject({ takesUser: false, takesApiKey: true });
    expect(resourceReportDefinition("apiKeys")).toMatchObject({ takesUser: true, takesApiKey: false });
    expect(resourceReportDefinition("models")).toMatchObject({ takesUser: true, takesApiKey: true });
    expect(new Set(RESOURCE_REPORTS.map((report) => report.kind)).size).toBe(RESOURCE_REPORTS.length);
  });
});

describe("names", () => {
  it("names a related resource by its kind, or as deleted", () => {
    expect(relatedName({ kind: "llmclient", name: "support_bot" })).toBe("support_bot (LLMClient)");
    expect(relatedName({ kind: "pluginmeta", name: "sql" })).toBe("sql (Plugin)");
    expect(relatedName({ kind: "guardrail", name: "" })).toBe("(deleted Guardrail)");
    expect(relatedName({ kind: "unknown", name: "x" })).toBe("x (unknown)");
    expect(relatedName({ kind: "", name: "(not attributed)" })).toBe("(not attributed)");
    expect(relatedName({ kind: "", name: "" })).toBe("(not attributed)");
  });

  it("names the usage that no user can be named for", () => {
    expect(resourceUserName({ userProfileId: null, username: "(not attributed)" })).toBe("(not attributed)");
    expect(resourceUserName({ userProfileId: 7, username: "admin" })).toBe("admin");
    expect(resourceUserName({ userProfileId: 7, username: "" })).toBe("(deleted user)");
  });
});

describe("footing", () => {
  const kinds = Object.keys(KIND_BREAKDOWNS) as ResourceReportKind[];
  it.each(kinds)("every table of a %s's reports foots, with a totals row", (kind) => {
    const problems: string[] = [];
    for (const report of [makeResourceUsageReport(kind), makeOwnResourceUsageReport(kind)]) {
      const offered = RESOURCE_REPORTS.filter((definition) => isResourceReportOffered(definition, report));
      for (const definition of offered) {
        problems.push(...footingProblems(resourceReportTables(definition.kind, report)));
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("the tables", () => {
  const report = makeResourceUsageReport("llmclient");

  it("usage by period, with the totals", () => {
    const [table] = resourceReportTables("period", report);
    expect(table.rows).toHaveLength(report.periods.length);
    expect(table.totals?.[1].csv).toBe(report.totals.requests);
    expect(table.columns.map((column) => column.csvHeader)).toContain("unpriced_calls");
  });

  it("a breakdown of usage", () => {
    const [users] = resourceReportTables("users", report);
    expect(names(users.rows)).toEqual(["admin", "staff", "(not attributed)"]);
    const [tools] = resourceReportTables("tools", report);
    expect(names(tools.rows)).toEqual(["stackademy_sql (Plugin)", "github (MCPClient)"]);
    const [sources] = resourceReportTables("sources", report);
    expect(names(sources.rows)).toEqual(["support_bot (LLMClient)", "(deleted Guardrail)"]);
    for (const kind of ["apiKeys", "accounts", "models", "providers"] as const) {
      expect(resourceReportTables(kind, report)[0].rows.length).toBeGreaterThan(0);
    }
  });

  it("the commands and the failed requests' statuses", () => {
    const [commands] = resourceReportTables("commands", report);
    expect(commands.rows[0].map((cell) => cell.csv)).toEqual(["prompt", "Chat", 28, 3]);
    const [statuses] = resourceReportTables("statuses", report);
    expect(names(statuses.rows)).toEqual(["400", "500"]);
    expect(statuses.totals?.[1].csv).toBe(report.totals.errors);
  });

  it("the Top 10 of the breakdowns that apply, and that the user sees, then the days", () => {
    const titles = (tables: { title: string }[]) => tables.map((table) => table.title);
    expect(titles(resourceReportTables("top10", report, "calls"))).toEqual([
      "Top 10 users by calls",
      "Top 10 API keys by calls",
      "Top 10 models by calls",
      "Top 10 providers by calls",
      "Top 10 sources by calls",
      "Top 10 tools by calls",
      "Top 10 days by calls",
    ]);
    const superuser = makeResourceUsageReport("llmclient", { scope: "all" });
    expect(titles(resourceReportTables("top10", superuser))).toContain("Top 10 accounts by cost");
    expect(titles(resourceReportTables("top10", makeOwnResourceUsageReport("llmclient")))).not.toContain(
      "Top 10 users by cost",
    );
    expect(titles(resourceReportTables("top10", makeResourceUsageReport("apikey")))).toEqual([
      "Top 10 models by cost",
      "Top 10 providers by cost",
      "Top 10 sources by cost",
      "Top 10 tools by cost",
      "Top 10 days by cost",
    ]);
  });
});
