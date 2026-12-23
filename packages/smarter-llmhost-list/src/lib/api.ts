/**
 * The LLMHosts report api: smarter.apps.backoffice.llmhost.api.web.reports in the Smarter backend. Its answers are the contract's
 * types (src/contract.gen.ts).
 *
 * GET /api/web/llmhost/reports/summary/: the LLMHosts and LLMHostComputes of the users whom the user may see, with the
 * query string's granularity (day, week or month), start and end (YYYY-MM-DD). By default, it covers the last 30 days,
 * 12 weeks or 12 months, up to today.
 */
import type { SessionContext } from "@smarter/common";
import { fetchReport, withQuery, type RangeQuery } from "@smarter/common/reports";

import type { LLMHostsReport } from "../contract.gen";

/** The report's url. */
export const LLMHOSTS_REPORT_URL = "/api/web/llmhost/reports/summary/";

/** The first key of every query of the report. */
export const LLMHOSTS_REPORT_QUERY_KEY = "smarter-llmhosts-report";

/** The report's url over a range. The default granularity is left out. */
export function llmHostsReportUrl(query: RangeQuery): string {
  const params = new URLSearchParams();
  if (query.granularity && query.granularity !== "day") params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return withQuery(LLMHOSTS_REPORT_URL, params);
}

/** Fetches the report. See fetchReport. */
export function fetchLLMHostsReport(
  sessionContext: SessionContext,
  query: RangeQuery,
  signal?: AbortSignal,
): Promise<LLMHostsReport> {
  return fetchReport(sessionContext, llmHostsReportUrl(query), signal);
}
