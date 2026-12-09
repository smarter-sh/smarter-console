/**
 * The curl command of a Proxy's Example tab: a request to the provider's api, through the Proxy, with a Smarter API
 * key. Its body is the provider's native request (see apiFamilies.ts in @smarter/common), for the Proxy's Provider's
 * default model.
 */
import { familyOfPath, nativeRequest, requestPaths, requestTarget, trimSlashes } from "@smarter/common";
import type { TemplateBody } from "@smarter/common";

import { sdkBaseUrl } from "../../lib/format";
import type { Proxy } from "../../lib/Types";

/** The environment variable that holds the Smarter API key, in the command. */
export const API_KEY_VARIABLE = "SMARTER_API_KEY";

/** The example's prompt, as an OpenAI chat completion without its model. */
const EXAMPLE_PROMPT: TemplateBody = {
  messages: [{ role: "user", content: "Hello! In one sentence, what can you do?" }],
  max_tokens: 256,
};

/**
 * The paths that the example may call: the Proxy's own, else the usual one of its api, for a Proxy that allows every
 * path: Anthropic's Messages for a provider that expects an x-api-key header, else a chat completion.
 *
 * @param proxy - The Proxy.
 * @returns The paths, those of an api family first.
 */
export function examplePaths(proxy: Proxy): string[] {
  const paths = requestPaths(proxy);
  if (paths.length) return paths;
  if (proxy.allowedPaths.length) return [];
  if (proxy.authHeader.toLowerCase() === "x-api-key") return ["v1/messages"];
  return ["chat/completions"];
}

/**
 * The url of a path of the Proxy.
 *
 * @param proxy - The Proxy.
 * @param path - The path of the provider's api, e.g. "chat/completions".
 * @returns The url, on the Proxy's custom domain once one is verified.
 */
export function exampleUrl(proxy: Proxy, path: string): string {
  const base = trimSlashes(sdkBaseUrl(proxy), false);
  const relative = path.replace(/^\/+/, "");
  return `${base}/${relative}`;
}

/** A value in single quotes, for a POSIX shell. */
function shellQuote(value: string): string {
  const escaped = value.replaceAll("'", `'\\''`);
  return `'${escaped}'`;
}

/**
 * The curl command that calls a path through the Proxy: a POST of the provider's native request for a path of an
 * api family, e.g. chat/completions, else a GET, e.g. of models.
 *
 * @param proxy - The Proxy.
 * @param path - The path of the provider's api.
 * @returns The command, one option per line.
 */
export function curlCommand(proxy: Proxy, path: string): string {
  const lines = [`curl ${shellQuote(exampleUrl(proxy, path))}`];
  lines.push(`  -H "Authorization: Bearer $${API_KEY_VARIABLE}"`);
  const family = familyOfPath(path);
  if (family) {
    const body = nativeRequest(family, EXAMPLE_PROMPT, requestTarget(proxy));
    const json = JSON.stringify(body, null, 2);
    lines.push(`  -H "Content-Type: application/json"`);
    lines.push(`  -d ${shellQuote(json)}`);
  }
  return lines.join(" \\\n");
}
