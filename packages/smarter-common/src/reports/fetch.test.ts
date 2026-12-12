import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import type { SessionContext } from "../lib/Types";

import { fetchReport, readReport, withQuery } from "./fetch";

const sessionContext = { smarterClient: "test", smarterClientVersion: "0", smarterRequestId: "1" } as SessionContext;

describe("withQuery", () => {
  it("adds a query string only when there are parameters", () => {
    expect(withQuery("/a/", new URLSearchParams())).toBe("/a/");
    expect(withQuery("/a/", new URLSearchParams({ start: "2026-12-01" }))).toBe("/a/?start=2026-12-01");
  });
});

describe("fetchReport", () => {
  it("returns the api's answer", async () => {
    server.use(http.get("/api/report/", () => HttpResponse.json({ rows: 2 })));
    expect(await fetchReport(sessionContext, "/api/report/")).toEqual({ rows: 2 });
  });

  it("throws the server's message, or the response's status", async () => {
    const refused = new Response(JSON.stringify({ error: "Not yours." }), { status: 403 });
    await expect(readReport(refused)).rejects.toThrow("Not yours.");
    const broken = new Response("<html>", { status: 502, statusText: "Bad Gateway" });
    await expect(readReport(broken)).rejects.toThrow("502 Bad Gateway");
  });
});
