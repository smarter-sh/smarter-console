/**
 * A Proxy's usage report api: smarter.apps.proxy.api.web.reports.usage in the Smarter backend. Its answers are the
 * contract's types (src/contract.gen.ts).
 *
 * GET /api/web/proxy/reports/usage/<proxy id>/, with the query string's granularity (day, week, month or year), start and
 * end (YYYY-MM-DD), user (a user profile id) and apiKey (a key id, or "none" for the requests without a key). Each
 * is optional: by default, the report covers the last 30 days, 12 weeks, 12 months or 5 years, up to today.
 */
import { getDjangoUrl } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import type { ProxyUsageQuery, ProxyUsageReport } from "../../contract.gen";

/** The first key of every usage report query. */
export const PROXY_USAGE_QUERY_KEY = "smarter-proxy-usage";

/** The apiKey of the requests without an API key. */
export const NO_API_KEY = "none";

/** The url of a Proxy's usage report, with its query. */
export function usageUrl(proxyId: number, query: ProxyUsageQuery): string {
  const params = new URLSearchParams();
  if (query.granularity) params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  if (query.user !== null && query.user !== undefined) params.set("user", String(query.user));
  if (query.apiKey) params.set("apiKey", query.apiKey);
  const search = params.toString();
  const url = `/api/web/proxy/reports/usage/${proxyId}/`;
  if (!search) return url;
  return `${url}?${search}`;
}

/**
 * Fetches a Proxy's usage report.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param proxyId - The Proxy's id.
 * @param query - The report's granularity, range and filters.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The report.
 * @throws Error - With the server's message, or the status of a failed response.
 */
export async function fetchUsageReport(
  sessionContext: SessionContext,
  proxyId: number,
  query: ProxyUsageQuery,
  signal?: AbortSignal,
): Promise<ProxyUsageReport> {
  const response = await getDjangoUrl(sessionContext, usageUrl(proxyId, query), signal);
  const body = (await response.json().catch(() => null)) as (ProxyUsageReport & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error || `${response.status} ${response.statusText}`);
  }
  return body;
}
