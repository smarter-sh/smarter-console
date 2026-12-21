/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them to answer its
 * requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { InterviewReport } from "../contract.gen";
import { INTERVIEW_REPORTS_URL } from "../lib/api";

import { makeLastRunsPage, makeReport, makeRunsPage } from "./fixtures";

/** The url pattern of an Interview's report. */
export const REPORT_URL = `${INTERVIEW_REPORTS_URL}report/:interviewId/`;

/** The url pattern of an Interview's runs. */
export const RUNS_URL = `${INTERVIEW_REPORTS_URL}runs/:interviewId/`;

/** The report api, whatever the range, and the runs api: the first page, then the last, after its cursor. */
export function interviewReportHandlers(report: InterviewReport = makeReport()) {
  return [
    http.get(REPORT_URL, () => HttpResponse.json(report)),
    http.get(RUNS_URL, ({ request }) => {
      const before = new URL(request.url).searchParams.get("before");
      return HttpResponse.json(before ? makeLastRunsPage() : makeRunsPage());
    }),
  ];
}

/** The report api failing. */
export const failingHandlers = [
  http.get(REPORT_URL, () => HttpResponse.json({ error: "Interview 12 not found." }, { status: 404 })),
];

export const handlers = interviewReportHandlers();
