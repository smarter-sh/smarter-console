/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them to answer its
 * requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { ExperimentReport } from "../contract.gen";
import { EXPERIMENT_REPORT_URL } from "../lib/api";

import { makeReport, makeSideBySideReport } from "./fixtures";

/** The url pattern of an LLMClient's A/B test report. */
export const REPORT_URL = `${EXPERIMENT_REPORT_URL}report/:llmclientId/`;

/**
 * The report api, whatever the range: a report, or the side-by-side test's when the request asks for "brevity", so
 * that choosing another experiment shows it.
 */
export function experimentReportHandlers(report: ExperimentReport = makeReport()) {
  return [
    http.get(REPORT_URL, ({ request }) => {
      const experiment = new URL(request.url).searchParams.get("experiment");
      return HttpResponse.json(experiment === "brevity" ? makeSideBySideReport() : report);
    }),
  ];
}

/** The report api failing. */
export const failingHandlers = [
  http.get(REPORT_URL, () => HttpResponse.json({ error: "LLMClient 7 not found." }, { status: 404 })),
];

export const handlers = experimentReportHandlers();
