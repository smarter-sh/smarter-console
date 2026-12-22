/**
 * The guardrail reports api: smarter.apps.backoffice.guardrail.api.web.reports in the Smarter backend. Its answers are the
 * contract's types (src/contract.gen.ts).
 *
 * - GET /api/web/guardrail/reports/summary/: one row per guardrail, with start and end (YYYY-MM-DD), the last 30 days
 *   by default.
 * - GET /api/web/guardrail/reports/detail/<guardrail id>/: a guardrail's detail, with granularity (day or week),
 *   start and end.
 * - GET /api/web/guardrail/reports/events/: a page of events, newest first, with its filters, and before (the
 *   previous page's nextCursor) and limit.
 * - POST /api/web/guardrail/reports/events/review/: marks events as reviewed.
 *
 * Whose events a user sees, and which they may review (an event's canReview), is the backend's decision. An event
 * excerpts a prompt, so nothing of one is ever logged, nor written to a CSV file.
 */
import { fetchDjangoUrl, type SessionContext } from "@smarter/common";
import { fetchReport, readReport, withQuery } from "@smarter/common/reports";

import type {
  GuardrailDetailQuery,
  GuardrailDetailReport,
  GuardrailEventsPage,
  GuardrailEventsQuery,
  GuardrailReviewResult,
  GuardrailSummaryQuery,
  GuardrailSummaryReport,
} from "../contract.gen";

/** The reports' url, under which summary/, detail/<id>/ and events/ are. */
export const GUARDRAIL_REPORTS_URL = "/api/web/guardrail/reports/";

/** The url that marks events as reviewed. */
export const REVIEW_URL = `${GUARDRAIL_REPORTS_URL}events/review/`;

/** The first key of every query of these reports, all of which a review makes stale. */
export const GUARDRAIL_REPORTS_QUERY_KEY = "smarter-guardrail-reports";

/** The events of a page. */
export const EVENTS_PAGE_SIZE = 50;

/** The most events that one request may mark as reviewed: the backend's MAX_PAGE_SIZE. */
export const MAX_REVIEW_SIZE = 200;

/** The filters of the events, without the page: each is optional. */
export type EventFilters = Omit<GuardrailEventsQuery, "before" | "limit">;

/** The url of the summary, with its range. */
export function summaryUrl(query: GuardrailSummaryQuery): string {
  const params = new URLSearchParams();
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return withQuery(`${GUARDRAIL_REPORTS_URL}summary/`, params);
}

/** The url of a guardrail's detail, with its range and granularity. */
export function detailUrl(guardrailId: number, query: GuardrailDetailQuery): string {
  const params = new URLSearchParams();
  if (query.granularity) params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return withQuery(`${GUARDRAIL_REPORTS_URL}detail/${guardrailId}/`, params);
}

/** The url of a page of events: the page before a cursor, or the newest. */
export function eventsUrl(filters: EventFilters, before: number | null): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value !== null && value !== undefined && value !== "") params.set(name, String(value));
  }
  if (before !== null) params.set("before", String(before));
  params.set("limit", String(EVENTS_PAGE_SIZE));
  return withQuery(`${GUARDRAIL_REPORTS_URL}events/`, params);
}

/** Fetches the summary. See fetchReport in @smarter/common/reports. */
export function fetchGuardrailSummary(
  sessionContext: SessionContext,
  query: GuardrailSummaryQuery,
  signal?: AbortSignal,
): Promise<GuardrailSummaryReport> {
  return fetchReport(sessionContext, summaryUrl(query), signal);
}

/** Fetches a guardrail's detail. See fetchReport in @smarter/common/reports. */
export function fetchGuardrailDetail(
  sessionContext: SessionContext,
  guardrailId: number,
  query: GuardrailDetailQuery,
  signal?: AbortSignal,
): Promise<GuardrailDetailReport> {
  return fetchReport(sessionContext, detailUrl(guardrailId, query), signal);
}

/** Fetches a page of events. See fetchReport in @smarter/common/reports. */
export function fetchGuardrailEvents(
  sessionContext: SessionContext,
  filters: EventFilters,
  before: number | null,
  signal?: AbortSignal,
): Promise<GuardrailEventsPage> {
  return fetchReport(sessionContext, eventsUrl(filters, before), signal);
}

/**
 * Marks events as reviewed by the user, MAX_REVIEW_SIZE at a time.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param eventIds - The events' ids, at least one.
 * @returns How many weren't reviewed yet, and now are, and how many still await review.
 * @throws Error - With the server's message, e.g. for a user who administers no account.
 */
export async function reviewEvents(sessionContext: SessionContext, eventIds: number[]): Promise<GuardrailReviewResult> {
  const result: GuardrailReviewResult = { reviewed: 0, awaitingReview: 0 };
  for (let first = 0; first < eventIds.length; first += MAX_REVIEW_SIZE) {
    const body = JSON.stringify({ eventIds: eventIds.slice(first, first + MAX_REVIEW_SIZE) });
    const response = await fetchDjangoUrl(sessionContext, REVIEW_URL, body);
    const answer = await readReport<GuardrailReviewResult>(response);
    result.reviewed += answer.reviewed;
    result.awaitingReview = answer.awaitingReview;
  }
  return result;
}
