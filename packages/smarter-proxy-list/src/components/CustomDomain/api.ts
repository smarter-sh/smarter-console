/**
 * A Proxy's custom domain api: smarter.apps.backoffice.proxy.api.web.custom_domain in the Smarter backend.
 *
 * GET /api/web/proxy/custom-domain/<proxy id>/ lists the CustomDomains of the user's account that the Proxy may
 * have, and whether the user may change it (only the Proxy's owner may). POST to the same url, with
 * {"customDomain": "<name>"} or {"customDomain": null}, sets or removes it, and answers the Proxy.
 */
import { fetchDjangoUrl, getDjangoUrl } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import type { Proxy } from "../../lib/Types";

/** The first key of every custom domain choices query. */
export const PROXY_CUSTOM_DOMAIN_QUERY_KEY = "smarter-proxy-custom-domain";

/** A CustomDomain that a Proxy may have. */
export type CustomDomainChoice = {
  id: number;
  name: string;
  /** e.g. "llm.example.com". The Proxy's custom host is "<its name>.<domainName>". */
  domainName: string;
  /** False until its DNS is verified: the Proxy is served on it only then. */
  verified: boolean;
};

/** The CustomDomains that a Proxy may have, and whether the user may change it. */
export type CustomDomainChoices = {
  canChange: boolean;
  customDomains: CustomDomainChoice[];
};

/** The url of a Proxy's custom domain api. */
export function customDomainUrl(proxyId: number): string {
  return `/api/web/proxy/custom-domain/${proxyId}/`;
}

/** The body's error, else the response's status. */
async function failure(response: Response): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  return new Error(body?.error || `${response.status} ${response.statusText}`);
}

/**
 * Fetches the CustomDomains that a Proxy may have.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param proxyId - The Proxy's id.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The choices.
 * @throws Error - With the server's message, or the status of a failed response.
 */
export async function fetchCustomDomainChoices(
  sessionContext: SessionContext,
  proxyId: number,
  signal?: AbortSignal,
): Promise<CustomDomainChoices> {
  const response = await getDjangoUrl(sessionContext, customDomainUrl(proxyId), signal);
  if (!response.ok) throw await failure(response);
  return (await response.json()) as CustomDomainChoices;
}

/**
 * Sets a Proxy's custom domain, or removes it.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param proxyId - The Proxy's id.
 * @param name - The CustomDomain's name, or null to remove it.
 * @returns The Proxy, with its new custom domain.
 * @throws Error - With the server's message, e.g. that another resource has the custom host.
 */
export async function saveCustomDomain(
  sessionContext: SessionContext,
  proxyId: number,
  name: string | null,
): Promise<Proxy> {
  const body = JSON.stringify({ customDomain: name });
  const response = await fetchDjangoUrl(sessionContext, customDomainUrl(proxyId), body);
  if (!response.ok) throw await failure(response);
  return (await response.json()) as Proxy;
}
