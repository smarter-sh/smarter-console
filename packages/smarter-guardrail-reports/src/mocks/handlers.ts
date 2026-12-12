/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them to answer its
 * requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { GuardrailDetailReport, GuardrailReportEvent, GuardrailSummaryReport } from "../contract.gen";
import { GUARDRAIL_REPORTS_URL, REVIEW_URL } from "../lib/api";

import { events as exampleEvents, makeDetail, makeEventsPage, makeSummary } from "./fixtures";

/** The url of the summary. */
export const SUMMARY_URL = `${GUARDRAIL_REPORTS_URL}summary/`;

/** The url pattern of a guardrail's detail. */
export const DETAIL_URL = `${GUARDRAIL_REPORTS_URL}detail/:guardrailId/`;

/** The url of the events. */
export const EVENTS_URL = `${GUARDRAIL_REPORTS_URL}events/`;

/** The summary api: the report, whatever the range. */
export function summaryHandlers(report: GuardrailSummaryReport = makeSummary()) {
  return [http.get(SUMMARY_URL, () => HttpResponse.json(report))];
}

/** A guardrail's detail api: the detail, whatever the guardrail and range, with the granularity asked for. */
export function detailHandlers(report: GuardrailDetailReport = makeDetail()) {
  return [
    http.get(DETAIL_URL, ({ request }) => {
      const isWeekly = new URL(request.url).searchParams.get("granularity") === "week";
      return HttpResponse.json({ ...report, granularity: isWeekly ? "week" : "day" });
    }),
  ];
}

/** Whether an event passes the filters of a query string, as the backend filters. */
function matches(event: GuardrailReportEvent, params: URLSearchParams): boolean {
  const source = (kind: "llmclient" | "proxy") => (event.sourceKind === kind ? event.sourceId : null);
  const values: Record<string, unknown> = {
    guardrail: event.guardrailId,
    deletedGuardrail: event.guardrailId === null ? event.guardrailName : null,
    llmclient: source("llmclient"),
    proxy: source("proxy"),
    category: event.category,
    disposition: event.disposition,
  };
  for (const [name, value] of Object.entries(values)) {
    const filter = params.get(name);
    if (filter !== null && filter !== String(value)) return false;
  }
  const review = params.get("review");
  if (review === "awaiting") return event.awaitingReview;
  if (review === "reviewed") return event.reviewed;
  return true;
}

/**
 * The events api, with its filters and pages, and the review api, which changes the events that it serves.
 *
 * @param initial - The events, newest first.
 * @param options - The size of a page, and whose events they are.
 */
export function eventsHandlers(
  initial: GuardrailReportEvent[] = exampleEvents,
  { pageSize = 50, scope = "all" }: { pageSize?: number; scope?: "all" | "account" | "own" } = {},
) {
  let events = initial;
  const awaiting = () => events.filter((event) => event.awaitingReview).length;
  return [
    http.get(EVENTS_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const before = Number(params.get("before") ?? Infinity);
      const rest = events.filter((event) => event.id < before && matches(event, params));
      const page = rest.slice(0, pageSize);
      const nextCursor = rest.length > pageSize ? page[page.length - 1].id : null;
      return HttpResponse.json(makeEventsPage({ scope, events: page, nextCursor, awaitingReview: awaiting() }));
    }),
    http.post(REVIEW_URL, async ({ request }) => {
      const { eventIds } = (await request.json()) as { eventIds: number[] };
      const unreviewed = awaiting();
      events = events.map((event) =>
        eventIds.includes(event.id) && event.canReview && event.awaitingReview
          ? { ...event, awaitingReview: false, reviewed: true, reviewedBy: "admin", reviewedAt: "2026-12-11T09:00:00Z" }
          : event,
      );
      return HttpResponse.json({ reviewed: unreviewed - awaiting(), awaitingReview: awaiting() });
    }),
  ];
}

/** Every api refuses or fails. */
export const errorHandlers = [
  http.get(SUMMARY_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.get(DETAIL_URL, () => HttpResponse.json({ error: "Guardrail 1 not found." }, { status: 404 })),
  http.get(EVENTS_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
  http.post(REVIEW_URL, () => HttpResponse.json({ error: "Only an administrator may review." }, { status: 403 })),
];

/** Every api, answered. */
export function handlers() {
  return [...summaryHandlers(), ...detailHandlers(), ...eventsHandlers()];
}
