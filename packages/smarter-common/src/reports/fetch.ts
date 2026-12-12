/**
 * The requests of a report's api: its url with a query string, and its answer, or its error. Every report's api module
 * is built from these, e.g. ./resource/api.ts.
 */
import { getDjangoUrl } from "../lib/django";
import type { SessionContext } from "../lib/Types";

/** A url with its query string, or without one if it has no parameters. */
export function withQuery(url: string, params: URLSearchParams): string {
  const search = params.toString();
  if (!search) return url;
  return `${url}?${search}`;
}

/**
 * Reads the answer of a report's api.
 *
 * @param response - The response.
 * @returns Its JSON.
 * @throws Error - With the server's message, or the status of a failed response.
 */
export async function readReport<R>(response: Response): Promise<R> {
  const body = (await response.json().catch(() => null)) as (R & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error || `${response.status} ${response.statusText}`);
  }
  return body;
}

/**
 * Fetches a report.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param url - The report's url, with its query.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The report.
 * @throws Error - With the server's message, or the status of a failed response.
 */
export async function fetchReport<R>(sessionContext: SessionContext, url: string, signal?: AbortSignal): Promise<R> {
  const response = await getDjangoUrl(sessionContext, url, signal);
  return readReport<R>(response);
}
