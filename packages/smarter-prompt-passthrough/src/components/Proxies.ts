/******************************************************************************
 * The Proxies that the signed-in user may use, from the Proxy app's list api
 * (smarter.apps.backoffice.proxy.views.listview.api.ProxyListApiView), which the Proxy
 * list page reads too. Its objects are smarter.apps.backoffice.proxy.serializers.
 * ProxySerializer's, of which the page reads only these fields.
 *****************************************************************************/
import { getDjangoUrl, gettext, interpolate } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import { loggerPrefix } from "../const";

/** A Proxy that the user may use, as the list api serializes it: the fields that the page reads. */
export interface Proxy {
  name: string;
  description: string | null;
  /** The name of its Provider. */
  providerName: string;
  /** Its Provider's default model, for the example requests. */
  providerDefaultModel: string | null;
  /**
   * The reasoning_effort that a chat completion with tools must send to the default model, e.g. "none"
   * for OpenAI's models that accept function tools only without reasoning, or null to send none.
   */
  providerDefaultModelToolsReasoningEffort?: string | null;
  /** The provider's api, to which the Proxy forwards. */
  upstreamUrl: string;
  /** Glob patterns of the paths that it forwards. Empty means all. */
  allowedPaths: string[];
  isActive: boolean;
}

/** The list api's page. */
interface ProxyListPage {
  objects: unknown[];
}

/** The most Proxies that the list api returns in a page: smarter.lib.django.pagination.MAX_PAGE_SIZE. */
export const MAX_PAGE_SIZE = 100;

const isProxy = (candidate: unknown): candidate is Proxy => {
  if (!candidate || typeof candidate !== "object") {
    return false;
  }
  const proxy = candidate as Partial<Proxy>;
  const hasName = typeof proxy.name === "string";
  const hasUpstreamUrl = typeof proxy.upstreamUrl === "string";
  const hasAllowedPaths = Array.isArray(proxy.allowedPaths);
  return hasName && hasUpstreamUrl && hasAllowedPaths;
};

/**
 * Fetch the Proxies that the user may use, by name: the list api's first page, of its largest size.
 *
 * :param sessionContext: The session, whose cookie authenticates the request.
 * :param proxiesApiUrl: The url of the Proxy list api.
 * :param signal: Aborts the request.
 * :returns: The Proxies, without the entries that aren't one.
 */
async function fetchProxies(sessionContext: SessionContext, proxiesApiUrl: string, signal?: AbortSignal) {
  const url = `${proxiesApiUrl}?page_size=${MAX_PAGE_SIZE}&ordering=name`;
  const response = await getDjangoUrl(sessionContext, url, signal);
  if (!response.ok) {
    throw new Error(interpolate(gettext("Failed to fetch proxies: %(status)s"), { status: response.status }));
  }
  const data = (await response.json()) as Partial<ProxyListPage>;
  const objects = Array.isArray(data.objects) ? data.objects : [];
  const proxies = objects.filter(isProxy);
  console.debug(loggerPrefix, `fetched ${proxies.length} Proxies from ${proxiesApiUrl}`);
  return proxies;
}

export default fetchProxies;
