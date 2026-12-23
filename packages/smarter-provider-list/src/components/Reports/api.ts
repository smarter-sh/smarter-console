/**
 * A Provider's usage report api: smarter.apps.backoffice.provider.api.web.reports.usage in the Smarter backend. Its answers are
 * the contract's types (src/contract.gen.ts).
 *
 * GET /api/web/provider/reports/usage/<provider id>/, with the query string's granularity (day, week, month or
 * year), start and end (YYYY-MM-DD), user (a user profile id) and apiKey (a key id, or "none" for the calls without
 * a key). Each is optional: by default, the report covers the last 30 days, 12 weeks, 12 months or 5 years, up to
 * today.
 */
import type { SessionContext } from "@smarter/common";
import { fetchReport, withQuery } from "@smarter/common/reports";

import type { ProviderUsageQuery, ProviderUsageReport } from "../../contract.gen";

/** The first key of every usage report query. */
export const PROVIDER_USAGE_QUERY_KEY = "smarter-provider-usage";

/** The apiKey of the calls without an API key. */
export const NO_API_KEY = "none";

/** The url of a Provider's usage report, with its query. */
export function usageUrl(providerId: number, query: ProviderUsageQuery): string {
  const params = new URLSearchParams();
  if (query.granularity) params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  if (query.user !== null && query.user !== undefined) params.set("user", String(query.user));
  if (query.apiKey) params.set("apiKey", query.apiKey);
  return withQuery(`/api/web/provider/reports/usage/${providerId}/`, params);
}

/**
 * Fetches a Provider's usage report.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param providerId - The Provider's id.
 * @param query - The report's granularity, range and filters.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The report.
 * @throws Error - With the server's message, or the status of a failed response.
 */
export function fetchUsageReport(
  sessionContext: SessionContext,
  providerId: number,
  query: ProviderUsageQuery,
  signal?: AbortSignal,
): Promise<ProviderUsageReport> {
  return fetchReport(sessionContext, usageUrl(providerId, query), signal);
}
