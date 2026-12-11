import { describe, expect, it } from "vitest";

import { makeBilling, makeUsageReport, ownUsageReport, superuserUsageReport } from "@/mocks/fixtures";

import { footingProblems, footTable, tableCsv, tableCsvFileName } from "@smarter/common/reports";

import {
  adminApiKeySecretName,
  billedApiKeyName,
  billingNotice,
  isOffered,
  projectName,
  REPORTS,
  reportDefinition,
  reportTables,
  sourceName,
  whyNot,
} from "./reports";

describe("reports", () => {
  it("defines each report of the menu", () => {
    expect(REPORTS.map((report) => report.kind)).toEqual([
      "period",
      "top10",
      "apiKey",
      "user",
      "account",
      "model",
      "source",
      "billing",
    ]);
    expect(() => reportDefinition("nope" as never)).toThrow("Unknown report: nope");
  });

  it("offers a report only to those who see whose calls it needs", () => {
    const user = reportDefinition("user");
    const account = reportDefinition("account");
    const billing = reportDefinition("billing");
    expect([whyNot(user, "account"), whyNot(user, "all")]).toEqual([null, null]);
    expect(whyNot(user, "own")).toBe("Only an account's admins see other users' calls.");
    expect([whyNot(account, "account"), whyNot(billing, "account")]).toEqual([
      "Only a superuser sees other accounts' calls.",
      "Only a superuser sees other accounts' calls.",
    ]);
    expect([whyNot(account, "all"), whyNot(billing, "all")]).toEqual([null, null]);
    expect(whyNot(reportDefinition("source"), "own")).toBeNull();
  });

  it("lists the billing only for a report that has it", () => {
    const billing = reportDefinition("billing");
    expect(isOffered(billing, null)).toBe(false);
    expect(isOffered(billing, makeUsageReport())).toBe(false);
    expect(isOffered(billing, superuserUsageReport)).toBe(true);
    expect(isOffered(reportDefinition("period"), null)).toBe(true);
  });

  it("names sources, projects and the provider's API keys, deleted ones too", () => {
    expect(sourceName("llmclient", "support_bot")).toBe("support_bot (LLMClient)");
    expect(sourceName("proxy", "passthrough")).toBe("passthrough (Proxy)");
    expect(sourceName("guardrail", "")).toBe("(deleted Guardrail)");
    expect(sourceName("llmclient", "")).toBe("(deleted LLMClient)");
    expect(sourceName(null, "(not attributed)")).toBe("(not attributed)");
    expect(projectName("proj_example")).toBe("proj_example");
    expect(projectName("")).toBe("(default)");
    expect(billedApiKeyName({ keyId: "k", name: "named", hint: "sk-...1" })).toBe("named");
    expect(billedApiKeyName({ keyId: "k", name: "", hint: "sk-...1" })).toBe("sk-...1");
    expect(billedApiKeyName({ keyId: "k", name: "", hint: "" })).toBe("k");
    expect(billedApiKeyName({ keyId: "", name: "", hint: "" })).toBe("No API key");
  });

  it("writes the usage by period, oldest first, with the totals", () => {
    const report = makeUsageReport();
    const [table] = reportTables("period", report);
    expect(table.rows).toHaveLength(report.periods.length);
    expect(table.rows[0][0].text).toBe("Dec 2, 2026");
    expect(table.totals?.map((cell) => cell.text)).toEqual(["Total", "30", "3,000", "1,500", "4,500", "$0.45", "1"]);
    const lines = tableCsv(table).trimEnd().split("\n");
    expect(lines[0]).toBe("period_start,calls,prompt_tokens,completion_tokens,total_tokens,cost_usd,unpriced_calls");
    expect(lines[2]).toBe("2026-12-03,4,400,200,600,0.06,0");
    expect(lines[lines.length - 1]).toBe("total,30,3000,1500,4500,0.45,1");
    expect(tableCsvFileName(report.providerName, report, table)).toBe(
      "first_example-usage-by-day-2026-12-02-2026-12-08.csv",
    );
  });

  it("writes the usage by API key, user, account, model and source", () => {
    const report = makeUsageReport();
    const [byKey] = reportTables("apiKey", report);
    expect(byKey.rows.map((row) => row[0].text)).toEqual(["production_backend", "No API key"]);
    expect(tableCsv(byKey).split("\n")[1]).toBe("production_backend,24,2400,1200,3600,0.36,1");
    const [byUser] = reportTables("user", report);
    expect(byUser.rows.map((row) => row[0].text)).toEqual(["admin", "staff"]);
    const [byAccount] = reportTables("account", report);
    expect(byAccount.rows.map((row) => row[0].text)).toEqual(["Acme Corp (3141-5926-5359)"]);
    const [byModel] = reportTables("model", report);
    expect(byModel.rows.map((row) => row[0].text)).toEqual(["gpt-5-mini", "(no model)"]);
    const [bySource] = reportTables("source", report);
    expect(bySource.rows.map((row) => row[0].text)).toEqual([
      "support_bot (LLMClient)",
      "openai_passthrough (Proxy)",
      "(deleted Guardrail)",
    ]);
    expect(tableCsvFileName(report.providerName, report, bySource)).toBe(
      "first_example-usage-by-source-2026-12-02-2026-12-08.csv",
    );
    expect(() => reportTables("nope" as never, report)).toThrow("Unknown report: nope");
  });

  it("ranks the top 10 by the chosen metric, without the rows that have none of it", () => {
    const tables = reportTables("top10", superuserUsageReport, "requests");
    expect(tables.map((table) => table.title)).toEqual([
      "Top 10 users by calls",
      "Top 10 API keys by calls",
      "Top 10 accounts by calls",
      "Top 10 models by calls",
      "Top 10 sources by calls",
      "Top 10 days by calls",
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
    const byCost = reportTables("top10", superuserUsageReport, "cost");
    expect(byCost[3].rows.map((row) => row[1].text)).toEqual(["gpt-5-mini"]);
    const empty = reportTables("top10", makeUsageReport({ users: [] }), "cost");
    expect(empty[0].empty).toBe("Nothing to rank by Cost in this range.");
  });

  it("keeps the top 10 to ten rows, and to what the user sees", () => {
    const periods = makeUsageReport().periods;
    const many = Array.from({ length: 14 }, (_, index) => ({ ...periods[1], start: `2026-11-${10 + index}` }));
    const tables = reportTables("top10", makeUsageReport({ scope: "own", users: [], periods: many }));
    expect(tables.map((table) => table.csvName)).toEqual(["top-api-keys", "top-models", "top-sources", "top-days"]);
    expect(tables[3].rows).toHaveLength(10);
  });

  it("writes the provider's billing by day, line item, project and API key", () => {
    const tables = reportTables("billing", superuserUsageReport);
    expect(tables.map((table) => table.title)).toEqual([
      "Billed by day",
      "Billed by line item",
      "Billed by project",
      "The provider's API keys",
    ]);
    const [days, lineItems, projects, apiKeys] = tables;
    expect(tableCsv(days)).toBe("day,cost_usd\n2026-12-03,0.1\n2026-12-04,0.4\n2026-12-08,0.25\ntotal,0.75\n");
    expect(days.rows[0][0].text).toBe("Dec 3, 2026");
    expect(lineItems.rows.map((row) => row[0].text)).toEqual(["gpt-5-mini, input", "gpt-5-mini, output"]);
    expect(tableCsv(lineItems).split("\n")[1]).toBe('"gpt-5-mini, input",0.5');
    expect(projects.rows.map((row) => row[0].text)).toEqual(["proj_example", "(default)"]);
    expect(apiKeys.rows.map((row) => row.map((cell) => cell.text))).toEqual([
      ["smarter_platform", "proj_example", "Yes, this platform's key", "30", "3,000", "1,500"],
      ["sk-...c3d4", "(default)", "", "12", "2,000", "800"],
    ]);
    expect(tableCsv(apiKeys).split("\n")[1]).toBe("smarter_platform,proj_example,true,30,3000,1500");
  });

  it("has no billing tables without the provider's billing", () => {
    expect(reportTables("billing", makeUsageReport())).toEqual([]);
    const notConfigured = makeUsageReport({ billing: makeBilling({ status: "not_configured" }) });
    expect(reportTables("billing", notConfigured)).toEqual([]);
  });

  it("says why the billing isn't shown, e.g. the Secret to create", () => {
    expect(adminApiKeySecretName("OpenAI")).toBe("openai_admin_api_key");
    expect(billingNotice(makeBilling(), "openai")).toBeNull();
    expect(billingNotice(makeBilling({ status: "not_configured" }), "OpenAI")).toBe(
      "Create the Secret openai_admin_api_key, with the provider's admin API key, to compare what Smarter recorded with what the provider billed.",
    );
    expect(billingNotice(makeBilling({ status: "unsupported" }), "openai")).toBe(
      "Smarter can't read this provider's usage and cost API, so there is no billing to compare with.",
    );
    expect(billingNotice(makeBilling({ status: "error", message: "401 Unauthorized" }), "openai")).toBe(
      "The provider's billing could not be read: 401 Unauthorized",
    );
    expect(billingNotice(makeBilling({ status: "error", message: "" }), "openai")).toBe(
      "The provider's billing could not be read: no reason given",
    );
  });

  it("has no usage by user in the top 10 for a user who sees only their own calls", () => {
    const tables = reportTables("top10", ownUsageReport);
    expect(tables.map((table) => table.csvName)).not.toContain("top-users");
  });

  it.each(REPORTS.map((report) => report.kind))("foots every table of the %s report", (kind) => {
    const reports = [makeUsageReport(), superuserUsageReport, ownUsageReport];
    expect(reports.flatMap((report) => footingProblems(reportTables(kind, report)))).toEqual([]);
  });

  it("totals the billing's projects and line items to what the provider billed, and its API keys' rows", () => {
    const tables = reportTables("billing", superuserUsageReport);
    const billed = superuserUsageReport.billing!.billedCost;
    expect(tables.slice(0, 3).map((table) => footTable(table).totals!.at(-1)!.csv)).toEqual([billed, billed, billed]);
    const apiKeys = tables[3];
    const requests = superuserUsageReport.billing!.apiKeys.reduce((sum, key) => sum + key.requests, 0);
    expect(footTable(apiKeys).totals![3].csv).toBe(requests);
    // a project's bill that doesn't add up to what the provider billed is flagged.
    const projects = reportTables("billing", {
      ...superuserUsageReport,
      billing: makeBilling({ billedCost: 1000 }),
    })[2];
    expect(footTable(projects).errors.map((error) => error.column)).toEqual(["Billed"]);
  });
});
