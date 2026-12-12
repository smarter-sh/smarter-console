import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { sessionContext } from "@/mocks/fixtures";
import { errorHandlers, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import {
  detailUrl,
  eventsUrl,
  fetchGuardrailDetail,
  fetchGuardrailEvents,
  fetchGuardrailSummary,
  MAX_REVIEW_SIZE,
  REVIEW_URL,
  reviewEvents,
  summaryUrl,
} from "./api";

describe("the urls", () => {
  it("leave out empty parameters", () => {
    expect(summaryUrl({})).toBe("/api/web/guardrail/reports/summary/");
    expect(summaryUrl({ start: "2026-12-01", end: "2026-12-02" })).toBe(
      "/api/web/guardrail/reports/summary/?start=2026-12-01&end=2026-12-02",
    );
    expect(detailUrl(3, {})).toBe("/api/web/guardrail/reports/detail/3/");
    expect(detailUrl(3, { granularity: "week", start: "2026-12-01", end: "2026-12-02" })).toBe(
      "/api/web/guardrail/reports/detail/3/?granularity=week&start=2026-12-01&end=2026-12-02",
    );
    expect(eventsUrl({ category: null, disposition: undefined }, null)).toBe(
      "/api/web/guardrail/reports/events/?limit=50",
    );
    expect(eventsUrl({ deletedGuardrail: "a b&c", review: "awaiting" }, 9)).toBe(
      "/api/web/guardrail/reports/events/?deletedGuardrail=a+b%26c&review=awaiting&before=9&limit=50",
    );
  });
});

describe("the fetches", () => {
  it("return the api's answers", async () => {
    server.use(...handlers());
    expect((await fetchGuardrailSummary(sessionContext, {})).guardrails).toHaveLength(5);
    expect((await fetchGuardrailDetail(sessionContext, 1, {})).name).toBe("mask_pii");
    expect((await fetchGuardrailEvents(sessionContext, {}, null)).events).toHaveLength(7);
  });

  it("throw the server's message", async () => {
    server.use(...errorHandlers);
    await expect(fetchGuardrailSummary(sessionContext, {})).rejects.toThrow("Database unavailable");
    await expect(fetchGuardrailDetail(sessionContext, 1, {})).rejects.toThrow("Guardrail 1 not found.");
    await expect(reviewEvents(sessionContext, [1])).rejects.toThrow("Only an administrator may review.");
  });
});

describe("reviewEvents", () => {
  it("sends no more than the api takes at a time, and adds up its answers", async () => {
    const sizes: number[] = [];
    server.use(
      http.post(REVIEW_URL, async ({ request }) => {
        const { eventIds } = (await request.json()) as { eventIds: number[] };
        sizes.push(eventIds.length);
        return HttpResponse.json({ reviewed: eventIds.length, awaitingReview: 7 - sizes.length });
      }),
    );
    const ids = Array.from({ length: MAX_REVIEW_SIZE + 1 }, (_, index) => index + 1);
    expect(await reviewEvents(sessionContext, ids)).toEqual({ reviewed: MAX_REVIEW_SIZE + 1, awaitingReview: 5 });
    expect(sizes).toEqual([MAX_REVIEW_SIZE, 1]);
  });
});
