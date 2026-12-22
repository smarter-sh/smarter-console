/**
 * The Interview reports api: smarter.apps.frontoffice.interview.api.web.reports in the Smarter backend. Its answers are the
 * contract's types (src/contract.gen.ts).
 *
 * - GET /api/web/interview/reports/report/<interview id>/: what the Interview's runs add up to, with start and end
 *   (YYYY-MM-DD), each optional.
 * - GET /api/web/interview/reports/runs/<interview id>/: a page of its runs, newest first, with start, end, before
 *   (the previous page's nextCursor) and limit.
 * - GET /api/web/interview/reports/csv/<interview id>/: the CSV of its runs, as a file to download.
 *
 * Whose runs a user sees is the backend's decision. A run's answers can hold personal data, so nothing of one is
 * ever logged.
 */
import type { SessionContext } from "@smarter/common";
import { fetchReport, withQuery } from "@smarter/common/reports";

import type { InterviewReport, InterviewReportQuery, InterviewRunsPage } from "../contract.gen";

/** The reports' url, under which report/<id>/, runs/<id>/ and csv/<id>/ are. */
export const INTERVIEW_REPORTS_URL = "/api/web/interview/reports/";

/** The first key of every query of these reports. */
export const INTERVIEW_REPORTS_QUERY_KEY = "smarter-interview-reports";

/** The runs of a page. */
export const RUNS_PAGE_SIZE = 25;

/** The query string of a range: its start and end, when they are set. */
function rangeParams(query: InterviewReportQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return params;
}

/** The url of an Interview's report, with its range. */
export function reportUrl(interviewId: number, query: InterviewReportQuery): string {
  return withQuery(`${INTERVIEW_REPORTS_URL}report/${interviewId}/`, rangeParams(query));
}

/** The url of a page of an Interview's runs: the page before a cursor, or the newest. */
export function runsUrl(interviewId: number, query: InterviewReportQuery, before: number | null): string {
  const params = rangeParams(query);
  if (before !== null) params.set("before", String(before));
  params.set("limit", String(RUNS_PAGE_SIZE));
  return withQuery(`${INTERVIEW_REPORTS_URL}runs/${interviewId}/`, params);
}

/** The url of the CSV of an Interview's runs, with its range: a link to it downloads the file. */
export function csvUrl(interviewId: number, query: InterviewReportQuery): string {
  return withQuery(`${INTERVIEW_REPORTS_URL}csv/${interviewId}/`, rangeParams(query));
}

/** Fetches an Interview's report. See fetchReport in @smarter/common/reports. */
export function fetchInterviewReport(
  sessionContext: SessionContext,
  interviewId: number,
  query: InterviewReportQuery,
  signal?: AbortSignal,
): Promise<InterviewReport> {
  return fetchReport(sessionContext, reportUrl(interviewId, query), signal);
}

/** Fetches a page of an Interview's runs. See fetchReport in @smarter/common/reports. */
export function fetchInterviewRuns(
  sessionContext: SessionContext,
  interviewId: number,
  query: InterviewReportQuery,
  before: number | null,
  signal?: AbortSignal,
): Promise<InterviewRunsPage> {
  return fetchReport(sessionContext, runsUrl(interviewId, query, before), signal);
}
