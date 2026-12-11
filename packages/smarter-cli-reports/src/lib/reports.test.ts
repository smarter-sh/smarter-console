import { describe, expect, it } from "vitest";

import { footingProblems, footTable, tableCsv } from "@smarter/common/reports";

import { makeSuperuserReport, makeUsageReport, ownUsageReport } from "@/mocks/fixtures";

import {
  cliUserName,
  commandCounts,
  REPORTS,
  reportDefinition,
  reportTables,
  resourceName,
  whenCell,
  whyNot,
  type ReportKind,
} from "./reports";

const KINDS = REPORTS.map((report) => report.kind);

describe("reports", () => {
  it("defines each report of the menu", () => {
    expect(KINDS).toEqual([
      "period",
      "top10",
      "commands",
      "kinds",
      "users",
      "apiKeys",
      "accounts",
      "resources",
      "failures",
    ]);
    expect(() => reportDefinition("nope" as ReportKind)).toThrow("Unknown report: nope");
    // a breakdown filters by the others, not by itself.
    expect(reportDefinition("users").takesUser).toBe(false);
    expect(reportDefinition("apiKeys").takesApiKey).toBe(false);
    expect(reportDefinition("period").takesGranularity).toBe(true);
    expect(reportDefinition("top10").takesRanking).toBe(true);
  });

  it("offers a report only to those who see whose commands it needs", () => {
    const users = reportDefinition("users");
    const accounts = reportDefinition("accounts");
    expect(whyNot(users, "own")).toBe("Only an account's admins see other users' commands.");
    expect([whyNot(users, "account"), whyNot(users, "all")]).toEqual([null, null]);
    expect(whyNot(accounts, "account")).toBe("Only a superuser sees other accounts' commands.");
    expect(whyNot(accounts, "all")).toBeNull();
    expect(whyNot(reportDefinition("commands"), "own")).toBeNull();
  });

  it.each(KINDS)("foots every table of the %s report", (kind) => {
    const reports = [makeUsageReport(), makeSuperuserReport(), ownUsageReport];
    expect(reports.flatMap((report) => footingProblems(reportTables(kind, report)))).toEqual([]);
  });

  it("writes the activity by period, with the range's own distinct counts, and the new users added up", () => {
    const report = makeUsageReport();
    const [table] = reportTables("period", report);
    expect(table.rows).toHaveLength(7);
    expect(table.rows[0][0].text).toBe("Dec 2, 2026");
    const totals = footTable(table).totals!.map((cell) => cell.text);
    // commands, errors, users, new users, API keys, accounts, anonymous.
    expect(totals).toEqual(["Total", "30", "2", "2", "1", "1", "1", "0"]);
  });

  it("ranks the Top 10 by commands or errors, the users only for an account's admins, the accounts for a superuser", () => {
    const titles = (report = makeUsageReport(), rankBy: "requests" | "errors" = "requests") =>
      reportTables("top10", report, rankBy).map((table) => table.title);
    expect(titles()).toEqual([
      "Top 10 commands by commands",
      "Top 10 kinds of resource by commands",
      "Top 10 users by commands",
      "Top 10 API keys by commands",
      "Top 10 resources by commands",
      "Top 10 days by commands",
    ]);
    expect(titles(ownUsageReport)).not.toContain("Top 10 users by commands");
    expect(titles(makeSuperuserReport())).toContain("Top 10 accounts by commands");
    const [commands] = reportTables("top10", makeUsageReport(), "errors");
    expect(commands.title).toBe("Top 10 commands by errors");
    expect(commands.rows.map((row) => row[1].text)).toEqual(["apply"]);
  });

  it("writes each breakdown", () => {
    const report = makeSuperuserReport();
    const [commands] = reportTables("commands", report);
    expect(commands.rows[0].map((cell) => cell.text)).toEqual(["apply", "18", "2", "2"]);
    const [kinds] = reportTables("kinds", report);
    expect(kinds.rows[1].map((cell) => cell.text)).toEqual(["Secret", "10", "0", "apply 4 · get 3 · delete 3"]);
    const [users] = reportTables("users", report);
    expect(users.rows.map((row) => row[0].text)).toEqual(["admin", "staff", "(anonymous)"]);
    expect(users.rows[2][3].text).toBe("—");
    const [apiKeys] = reportTables("apiKeys", report);
    expect(apiKeys.rows.map((row) => row[0].text)).toEqual(["ci_pipeline", "No API key"]);
    const [accounts] = reportTables("accounts", report);
    expect(accounts.rows[0][0].text).toBe("Example Corp (3141-5926-5359)");
    const [resources] = reportTables("resources", report);
    expect(resources.rows.map((row) => row[0].text)).toEqual(["support_bot (llmclient)", "(deleted secret)"]);
    expect(footTable(resources).totals!.map((cell) => cell.text)).toEqual(["Total", "", "23", "2", "17", ""]);
    const [statuses, failures] = reportTables("failures", report);
    expect(statuses.rows[0].map((cell) => cell.text)).toEqual(["400", "2"]);
    expect(failures.rows[0].map((cell) => cell.text)).toEqual(["apply", "LLMClient", "400", "2"]);
  });

  it("downloads a table with its totals", () => {
    const [failures] = reportTables("failures", makeUsageReport()).slice(1);
    expect(tableCsv(failures)).toBe("command,thing,status,requests\napply,LLMClient,400,2\ntotal,,,2\n");
  });

  it("names users, resources, kinds' commands and times", () => {
    expect(cliUserName({ userProfileId: null, username: "(anonymous)" })).toBe("(anonymous)");
    expect(cliUserName({ userProfileId: 3, username: "" })).toBe("(deleted user)");
    expect(resourceName({ kind: "secret", name: "openai_api_key" })).toBe("openai_api_key (secret)");
    expect(commandCounts([])).toBe("");
    expect(whenCell(null)).toEqual({ text: "—", csv: "" });
    expect(whenCell("2026-12-08T17:30:00Z").csv).toBe("2026-12-08T17:30:00Z");
  });
});
