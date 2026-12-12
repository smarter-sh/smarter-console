import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import { sessionContext } from "../../mocks/example";
import { makeHistoryPage, makeResourceSummary, makeResourceUsageReport } from "../../mocks/resourceReports";

import {
  fetchHistoryPage,
  fetchSummary,
  fetchUsageReport,
  historyUrl,
  RESOURCE_REPORT_URLS,
  summaryUrl,
  usageUrl,
} from "./api";

describe("the reports' urls", () => {
  it("are each kind's", () => {
    expect(usageUrl("llmclient", "12", {})).toBe("/api/web/llmclient/reports/usage/12/");
    expect(usageUrl("apikey", "4f1c2a9e", {})).toBe("/api/web/authtoken/reports/usage/4f1c2a9e/");
    expect(usageUrl("extension", "weather", {})).toBe("/api/web/llmtool/reports/extensions/usage/weather/");
    expect(Object.keys(RESOURCE_REPORT_URLS).sort()).toEqual(
      [
        "apikey",
        "customdomain",
        "extension",
        "llmclient",
        "llmtool",
        "mcpclient",
        "vectorsearch",
        "vectorstore",
      ].sort(),
    );
  });

  it("carry a usage report's query", () => {
    const url = usageUrl("mcpclient", "6", {
      granularity: "week",
      start: "2026-11-01",
      end: "2026-11-30",
      user: 0,
      apiKey: "none",
    });
    expect(url).toBe(
      "/api/web/mcpclient/reports/usage/6/?granularity=week&start=2026-11-01&end=2026-11-30&user=0&apiKey=none",
    );
    expect(usageUrl("mcpclient", "6", { user: null, apiKey: null, start: null })).toBe(
      "/api/web/mcpclient/reports/usage/6/",
    );
  });

  it("page a history", () => {
    expect(historyUrl("customdomain", "3", null, false)).toBe("/api/web/customdomain/reports/history/3/?limit=50");
    expect(historyUrl("customdomain", "3", "abc", true)).toBe(
      "/api/web/customdomain/reports/history/3/?limit=50&before=abc&errorsOnly=true",
    );
  });

  it("give a summary's range", () => {
    expect(summaryUrl("llmtool", {})).toBe("/api/web/llmtool/reports/summary/");
    expect(summaryUrl("llmtool", { start: "2026-01-01", end: "2026-06-30" })).toBe(
      "/api/web/llmtool/reports/summary/?start=2026-01-01&end=2026-06-30",
    );
  });
});

describe("fetching the reports", () => {
  it("answers each report", async () => {
    const report = makeResourceUsageReport("llmclient");
    const page = makeHistoryPage("llmclient");
    const summary = makeResourceSummary("llmclient");
    server.use(
      http.get("/api/web/llmclient/reports/usage/12/", () => HttpResponse.json(report)),
      http.get("/api/web/llmclient/reports/history/12/", () => HttpResponse.json(page)),
      http.get("/api/web/llmclient/reports/summary/", () => HttpResponse.json(summary)),
    );
    expect(await fetchUsageReport(sessionContext, "llmclient", "12", {})).toEqual(report);
    expect(await fetchHistoryPage(sessionContext, "llmclient", "12", null, false)).toEqual(page);
    expect(await fetchSummary(sessionContext, "llmclient", {})).toEqual(summary);
  });

  it("throws the server's message, or the status", async () => {
    server.use(
      http.get("/api/web/llmclient/reports/usage/12/", () =>
        HttpResponse.json({ error: "Not found" }, { status: 404 }),
      ),
      http.get("/api/web/llmclient/reports/summary/", () => new HttpResponse("oops", { status: 502 })),
    );
    await expect(fetchUsageReport(sessionContext, "llmclient", "12", {})).rejects.toThrow("Not found");
    await expect(fetchSummary(sessionContext, "llmclient", {})).rejects.toThrow("502");
  });
});
