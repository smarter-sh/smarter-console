/**
 * A Proxy's history api: smarter.apps.proxy.api.web.reports.history in the Smarter backend. Its answers are the
 * contract's types (src/contract.gen.ts).
 *
 * GET /api/web/proxy/reports/history/<proxy id>/, with the query string's before (the previous page's nextCursor), limit,
 * user, apiKey and errorsOnly. A page is the Proxy's requests, newest first; the backend pages with a keyset, so that
 * a Proxy with many thousands of requests pages as fast as one with ten.
 */
import { getDjangoUrl } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import type { ProxyHistoryPage } from "../../contract.gen";

/** The first key of every history query. */
export const PROXY_HISTORY_QUERY_KEY = "smarter-proxy-history";

/** The requests of a page. */
export const HISTORY_PAGE_SIZE = 50;

/** The url of a page of a Proxy's history. */
export function historyUrl(proxyId: number, before: string | null, errorsOnly: boolean): string {
  const params = new URLSearchParams();
  params.set("limit", String(HISTORY_PAGE_SIZE));
  if (before) params.set("before", before);
  if (errorsOnly) params.set("errorsOnly", "true");
  return `/api/web/proxy/reports/history/${proxyId}/?${params.toString()}`;
}

/**
 * Fetches a page of a Proxy's history.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param proxyId - The Proxy's id.
 * @param before - The previous page's nextCursor, or null for the newest requests.
 * @param errorsOnly - Only the requests that failed.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The page.
 * @throws Error - With the server's message, or the status of a failed response.
 */
export async function fetchHistoryPage(
  sessionContext: SessionContext,
  proxyId: number,
  before: string | null,
  errorsOnly: boolean,
  signal?: AbortSignal,
): Promise<ProxyHistoryPage> {
  const response = await getDjangoUrl(sessionContext, historyUrl(proxyId, before, errorsOnly), signal);
  const body = (await response.json().catch(() => null)) as (ProxyHistoryPage & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error || `${response.status} ${response.statusText}`);
  }
  return body;
}
