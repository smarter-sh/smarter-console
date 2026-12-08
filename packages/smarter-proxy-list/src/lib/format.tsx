/**
 * Formatting of Proxy attributes, shared by ListView, DetailView, StatusBar and Toolbar.
 */
import type { Proxy } from "./Types";
import { gettext, interpolate, ngettext } from "@smarter/common";

/** The absolute URL of the Proxy's passthrough endpoint, to use as the base URL of the provider's SDK. */
export function proxyUrl(proxy: Proxy): string {
  if (!proxy.url) return "";
  return new URL(proxy.url, window.location.origin).toString();
}

/** The base URL that the provider's SDK uses: the Proxy's custom domain URL, else its own. */
export function sdkBaseUrl(proxy: Proxy): string {
  if (proxy.customUrl) return proxy.customUrl;
  return proxyUrl(proxy);
}

/**
 * A Python example that calls the provider through the Proxy with a Smarter API key: Anthropic's SDK for a provider
 * that expects an x-api-key header, else OpenAI's, which most providers' APIs are compatible with.
 */
export function quickStart(proxy: Proxy, token: string): string {
  const baseUrl = sdkBaseUrl(proxy);
  if (proxy.authHeader.toLowerCase() === "x-api-key") {
    return [
      "from anthropic import Anthropic",
      "",
      `client = Anthropic(base_url="${baseUrl}", api_key="${token}")`,
      'message = client.messages.create(model="claude-haiku-5-5", max_tokens=256, messages=[{"role": "user", "content": "Hello"}])',
      "print(message.content[0].text)",
    ].join("\n");
  }
  return [
    "from openai import OpenAI",
    "",
    `client = OpenAI(base_url="${baseUrl}", api_key="${token}")`,
    'response = client.chat.completions.create(model="gpt-5-mini", messages=[{"role": "user", "content": "Hello"}])',
    "print(response.choices[0].message.content)",
  ].join("\n");
}

/** The host of the provider's API, e.g. "api.openai.com". */
export function upstreamHost(proxy: Proxy): string {
  try {
    return new URL(proxy.upstreamUrl).host;
  } catch {
    return proxy.upstreamUrl || "—";
  }
}

/** How the API key is sent, e.g. "Authorization: Bearer" or "x-api-key". */
export function formatAuth(proxy: Proxy): string {
  return proxy.authScheme ? `${proxy.authHeader}: ${proxy.authScheme}` : proxy.authHeader;
}

/** The API key's Secret, and whether it is the Proxy's own or its Provider's. */
export function formatApiKey(proxy: Proxy): string {
  if (!proxy.apiKeySecretName) return gettext("None");
  return proxy.apiKeySecret
    ? proxy.apiKeySecretName
    : interpolate(gettext("%(secret)s (provider's)"), { secret: proxy.apiKeySecretName });
}

/** The allowed paths, e.g. "4 paths", or "All paths". */
export function formatAllowedPaths(proxy: Proxy): string {
  const count = proxy.allowedPaths?.length || 0;
  if (!count) return gettext("All paths");
  return interpolate(ngettext("%(count)s path", "%(count)s paths", count), { count });
}
