import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { makeUsageReport, sessionContext } from "@/mocks/fixtures";
import { USAGE_URL } from "@/mocks/handlers";
import { server } from "@test/server";

import { fetchUsageReport, usageUrl } from "./api";

describe("Reports api", () => {
  it("puts only the query's fields that are set in the url", () => {
    expect(usageUrl(3, {})).toBe("/api/web/provider/reports/usage/3/");
    expect(usageUrl(3, { granularity: "week", start: "2026-11-01", end: "2026-12-08", user: 0, apiKey: "none" })).toBe(
      "/api/web/provider/reports/usage/3/?granularity=week&start=2026-11-01&end=2026-12-08&user=0&apiKey=none",
    );
    expect(usageUrl(3, { granularity: "day", start: null, end: null, user: null, apiKey: null })).toBe(
      "/api/web/provider/reports/usage/3/?granularity=day",
    );
  });

  it("answers the report, or throws the server's error", async () => {
    server.use(http.get(USAGE_URL, () => HttpResponse.json(makeUsageReport())));
    expect((await fetchUsageReport(sessionContext, 1, {})).totals.requests).toBe(30);

    server.use(http.get(USAGE_URL, () => HttpResponse.json({ error: "Provider 1 not found." }, { status: 404 })));
    await expect(fetchUsageReport(sessionContext, 1, {})).rejects.toThrow("Provider 1 not found.");

    server.use(
      http.get(USAGE_URL, () => new HttpResponse("<html></html>", { status: 502, statusText: "Bad Gateway" })),
    );
    await expect(fetchUsageReport(sessionContext, 1, {})).rejects.toThrow("502 Bad Gateway");
  });
});
