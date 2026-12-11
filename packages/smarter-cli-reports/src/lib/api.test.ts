import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { sessionContext } from "@/mocks/fixtures";
import { HISTORY_URL, USAGE_URL } from "@/mocks/handlers";
import { server } from "@test/server";

import { fetchHistoryPage, fetchUsageReport, historyUrl, usageUrl } from "./api";

describe("the cli reports' api", () => {
  it("asks for the usage report with its query", () => {
    expect(usageUrl({})).toBe("/api/web/cli/reports/usage/");
    expect(usageUrl({ granularity: "week", start: "2026-12-01", end: "2026-12-31", user: 0, apiKey: "none" })).toBe(
      "/api/web/cli/reports/usage/?granularity=week&start=2026-12-01&end=2026-12-31&user=0&apiKey=none",
    );
  });

  it("asks for a page of the history", () => {
    expect(historyUrl({})).toBe("/api/web/cli/reports/history/?limit=50");
    expect(historyUrl({ before: "abc", limit: 10, errorsOnly: true, changesOnly: true })).toBe(
      "/api/web/cli/reports/history/?limit=10&before=abc&errorsOnly=true&changesOnly=true",
    );
  });

  it("throws the server's message, or the status without one", async () => {
    server.use(
      http.get(USAGE_URL, () => HttpResponse.json({ error: "start must not be after end." }, { status: 400 })),
    );
    await expect(fetchUsageReport(sessionContext, {})).rejects.toThrow("start must not be after end.");
    server.use(http.get(HISTORY_URL, () => new HttpResponse("oops", { status: 502, statusText: "Bad Gateway" })));
    await expect(fetchHistoryPage(sessionContext, {})).rejects.toThrow("502 Bad Gateway");
  });
});
