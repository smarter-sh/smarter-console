/**
 * The resource usage reports' api: smarter.lib.reports.engine.views in the Smarter backend, which every kind of
 * resource that these reports cover mounts at its own url (see RESOURCE_REPORT_URLS). Its answers are the contract's
 * types (./contract.gen.ts).
 *
 * - GET <kind's url>usage/<resource id>/: a resource's usage report, with the query string's granularity (day, week,
 *   month or year), start and end (YYYY-MM-DD), user (a user profile id) and apiKey (a key id, or "none" for the
 *   requests without a key). By default, it covers the last 30 days, 12 weeks, 12 months or 5 years, up to today.
 * - GET <kind's url>history/<resource id>/: a page of a resource's requests, newest first, with before (the previous
 *   page's nextCursor), limit, user, apiKey and errorsOnly.
 * - GET <kind's url>summary/: the usage of every resource of the kind that the user may read, with start and end. By
 *   default, it covers the last 12 months.
 *
 * A resource's id in these urls is its id, or an API key's key id, or an Extension's slug.
 */
import { getDjangoUrl } from "../../lib/django";
import type { SessionContext } from "../../lib/Types";
import type { UsageQuery } from "../reports";

import type { ResourceHistoryPage, ResourceUsageReport, ResourceUsageSummary } from "./contract.gen";

/** A kind of resource that these reports cover: "llmtool" is a plugin. */
export type ResourceReportKind = ResourceUsageReport["kind"];

/** Each kind's reports' url, under which its usage/, history/ and summary/ are. */
export const RESOURCE_REPORT_URLS: Record<ResourceReportKind, string> = {
  llmclient: "/api/web/llmclient/reports/",
  apikey: "/api/web/authtoken/reports/",
  customdomain: "/api/web/customdomain/reports/",
  llmtool: "/api/web/llmtool/reports/",
  extension: "/api/web/llmtool/reports/extensions/",
  mcpclient: "/api/web/mcpclient/reports/",
};

/** The first key of every usage report query, of every kind. */
export const RESOURCE_USAGE_QUERY_KEY = "smarter-resource-usage";

/** The first key of every history query, of every kind. */
export const RESOURCE_HISTORY_QUERY_KEY = "smarter-resource-history";

/** The first key of every summary query, of every kind. */
export const RESOURCE_SUMMARY_QUERY_KEY = "smarter-resource-summary";

/** The requests of a history page. */
export const HISTORY_PAGE_SIZE = 50;

/** A url with its query string, or without one if it has no parameters. */
function withQuery(url: string, params: URLSearchParams): string {
  const search = params.toString();
  if (!search) return url;
  return `${url}?${search}`;
}

/** The url of a resource's usage report, with its query. */
export function usageUrl(kind: ResourceReportKind, resourceId: string, query: UsageQuery): string {
  const params = new URLSearchParams();
  if (query.granularity) params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  if (query.user !== null && query.user !== undefined) params.set("user", String(query.user));
  if (query.apiKey) params.set("apiKey", query.apiKey);
  const url = `${RESOURCE_REPORT_URLS[kind]}usage/${encodeURIComponent(resourceId)}/`;
  return withQuery(url, params);
}

/** The url of a page of a resource's history: the page before a cursor, or the newest. */
export function historyUrl(
  kind: ResourceReportKind,
  resourceId: string,
  before: string | null,
  errorsOnly: boolean,
): string {
  const params = new URLSearchParams();
  params.set("limit", String(HISTORY_PAGE_SIZE));
  if (before) params.set("before", before);
  if (errorsOnly) params.set("errorsOnly", "true");
  const url = `${RESOURCE_REPORT_URLS[kind]}history/${encodeURIComponent(resourceId)}/`;
  return withQuery(url, params);
}

/** The url of a kind's summary, over a range: by default, the last 12 months. */
export function summaryUrl(kind: ResourceReportKind, range: { start?: string | null; end?: string | null }): string {
  const params = new URLSearchParams();
  if (range.start) params.set("start", range.start);
  if (range.end) params.set("end", range.end);
  return withQuery(`${RESOURCE_REPORT_URLS[kind]}summary/`, params);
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

/** Fetches a resource's usage report. See fetchReport. */
export function fetchUsageReport(
  sessionContext: SessionContext,
  kind: ResourceReportKind,
  resourceId: string,
  query: UsageQuery,
  signal?: AbortSignal,
): Promise<ResourceUsageReport> {
  return fetchReport(sessionContext, usageUrl(kind, resourceId, query), signal);
}

/** Fetches a page of a resource's history. See fetchReport. */
export function fetchHistoryPage(
  sessionContext: SessionContext,
  kind: ResourceReportKind,
  resourceId: string,
  before: string | null,
  errorsOnly: boolean,
  signal?: AbortSignal,
): Promise<ResourceHistoryPage> {
  return fetchReport(sessionContext, historyUrl(kind, resourceId, before, errorsOnly), signal);
}

/** Fetches a kind's summary. See fetchReport. */
export function fetchSummary(
  sessionContext: SessionContext,
  kind: ResourceReportKind,
  range: { start?: string | null; end?: string | null },
  signal?: AbortSignal,
): Promise<ResourceUsageSummary> {
  return fetchReport(sessionContext, summaryUrl(kind, range), signal);
}
