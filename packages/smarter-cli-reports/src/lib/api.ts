/**
 * The cli's usage reports api: smarter.apps.api.web.cli.reports in the Smarter backend. Its answers are the
 * contract's types (src/contract.gen.ts).
 *
 * - GET /api/web/cli/reports/usage/: the usage report, with the query string's granularity (day, week, month or
 *   year), start and end (YYYY-MM-DD), user (a user profile id) and apiKey (a key id, or "none" for the commands
 *   without a key). By default, it covers the last 30 days, 12 weeks, 12 months or 5 years, up to today.
 * - GET /api/web/cli/reports/history/: a page of the commands, newest first, with before (the previous page's
 *   nextCursor), limit, errorsOnly and changesOnly (apply, delete, deploy and undeploy only).
 */
import { getDjangoUrl, type SessionContext } from "@smarter/common";

import type { CliHistoryPage, CliHistoryQuery, CliUsageQuery, CliUsageReport } from "../contract.gen";

/** The reports' url, under which usage/ and history/ are. */
export const CLI_REPORTS_URL = "/api/web/cli/reports/";

/** The first key of every usage report query. */
export const CLI_USAGE_QUERY_KEY = "smarter-cli-usage";

/** The first key of every history query. */
export const CLI_HISTORY_QUERY_KEY = "smarter-cli-history";

/** The commands of a history page. */
export const HISTORY_PAGE_SIZE = 50;

/** A url with its query string, or without one if it has no parameters. */
function withQuery(url: string, params: URLSearchParams): string {
  const search = params.toString();
  if (!search) return url;
  return `${url}?${search}`;
}

/** The url of the usage report, with its query. */
export function usageUrl(query: CliUsageQuery): string {
  const params = new URLSearchParams();
  if (query.granularity) params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  if (query.user !== null && query.user !== undefined) params.set("user", String(query.user));
  if (query.apiKey) params.set("apiKey", query.apiKey);
  return withQuery(`${CLI_REPORTS_URL}usage/`, params);
}

/** The url of a page of the history: the page before query.before, or the newest. */
export function historyUrl(query: CliHistoryQuery): string {
  const params = new URLSearchParams();
  params.set("limit", String(query.limit ?? HISTORY_PAGE_SIZE));
  if (query.before) params.set("before", query.before);
  if (query.errorsOnly) params.set("errorsOnly", "true");
  if (query.changesOnly) params.set("changesOnly", "true");
  return withQuery(`${CLI_REPORTS_URL}history/`, params);
}

/**
 * Fetches one of the reports.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param url - The report's url, with its query.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The report.
 * @throws Error - With the server's message, or the status of a failed response.
 */
async function fetchReport<R>(sessionContext: SessionContext, url: string, signal?: AbortSignal): Promise<R> {
  const response = await getDjangoUrl(sessionContext, url, signal);
  const body = (await response.json().catch(() => null)) as (R & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error || `${response.status} ${response.statusText}`);
  }
  return body;
}

/** Fetches the usage report. See fetchReport. */
export function fetchUsageReport(
  sessionContext: SessionContext,
  query: CliUsageQuery,
  signal?: AbortSignal,
): Promise<CliUsageReport> {
  return fetchReport(sessionContext, usageUrl(query), signal);
}

/** Fetches a page of the history. See fetchReport. */
export function fetchHistoryPage(
  sessionContext: SessionContext,
  query: CliHistoryQuery,
  signal?: AbortSignal,
): Promise<CliHistoryPage> {
  return fetchReport(sessionContext, historyUrl(query), signal);
}
