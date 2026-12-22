/**
 * The A/B test report api: smarter.apps.frontoffice.llmclient.api.web.experiments in the Smarter backend. Its answers are the
 * contract's types (src/contract.gen.ts).
 *
 * - GET /api/web/llmclient/experiments/report/<llmclient id>/: how each variant of one of the LLMClient's experiments
 *   compares with the control, with experiment (a name, or none for the current one), start and end (YYYY-MM-DD),
 *   each optional.
 * - GET /api/web/llmclient/experiments/csv/<llmclient id>/: the CSV of the experiment's sessions or pairs, as a file to
 *   download.
 *
 * Who may read the report is the backend's decision: anyone who may read the LLMClient.
 */
import type { SessionContext } from "@smarter/common";
import { fetchReport, withQuery } from "@smarter/common/reports";

import type { ExperimentReport, ExperimentReportQuery } from "../contract.gen";

/** The report's url, under which report/<id>/ and csv/<id>/ are. */
export const EXPERIMENT_REPORT_URL = "/api/web/llmclient/experiments/";

/** The first key of every query of the report. */
export const EXPERIMENT_REPORT_QUERY_KEY = "smarter-experiment-reports";

/** The query string of a query: its experiment, start and end, when they are set. */
function queryParams(query: ExperimentReportQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.experiment) params.set("experiment", query.experiment);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return params;
}

/** The url of an LLMClient's A/B test report. */
export function reportUrl(llmclientId: number, query: ExperimentReportQuery): string {
  return withQuery(`${EXPERIMENT_REPORT_URL}report/${llmclientId}/`, queryParams(query));
}

/** The url of the CSV of an LLMClient's experiment: a link to it downloads the file. */
export function csvUrl(llmclientId: number, query: ExperimentReportQuery): string {
  return withQuery(`${EXPERIMENT_REPORT_URL}csv/${llmclientId}/`, queryParams(query));
}

/** Fetches an LLMClient's A/B test report. See fetchReport in @smarter/common/reports. */
export function fetchExperimentReport(
  sessionContext: SessionContext,
  llmclientId: number,
  query: ExperimentReportQuery,
  signal?: AbortSignal,
): Promise<ExperimentReport> {
  return fetchReport(sessionContext, reportUrl(llmclientId, query), signal);
}
