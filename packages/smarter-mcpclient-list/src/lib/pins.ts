/**
 * The pins api of an MCPClient: smarter.apps.backoffice.mcpclient.api.v1.views in the Smarter backend.
 *
 * - GET /api/v1/mcpclients/<hashed id>/pins/: the MCPClient's pinned tool definitions, newest first.
 * - POST /api/v1/mcpclients/<hashed id>/pins/<pin id>/approve/ (or reject/): decides one, as its owner. The backend
 *   journals the decision, and answers with the pin in the journal's envelope, {"data": pin, ...}.
 *
 * A definition is what an MCP server tells the LLM, and may be written to mislead it, so nothing of one is logged.
 */
import { fetchDjangoUrl, getDjangoUrl, gettext, type SessionContext } from "@smarter/common";

import type { MCPClient, MCPToolPin, MCPToolPinDecision, MCPToolPins } from "./Types";

/** The first key of the pins' queries, which a decision makes stale. */
export const PINS_QUERY_KEY = "smarter-mcpclient-pins";

/** What a pin is of, for a person: the tool's name, or the server's instructions. */
export function pinLabel(pin: Pick<MCPToolPin, "kind" | "name">): string {
  if (pin.kind === "instructions") return gettext("The server's instructions");
  return pin.name;
}

/** The url of an MCPClient's pins. */
export function pinsUrl(mcpclient: Pick<MCPClient, "hashedId">): string {
  return `/api/v1/mcpclients/${mcpclient.hashedId}/pins/`;
}

/** The url that approves or rejects one of an MCPClient's pins. */
export function decisionUrl(mcpclient: Pick<MCPClient, "hashedId">, pinId: number, decision: MCPToolPinDecision) {
  return `${pinsUrl(mcpclient)}${pinId}/${decision}/`;
}

/**
 * The JSON of an answer, or an Error with the server's message: the api's own {"detail": message}, or Smarter's
 * {"error": message}.
 */
async function answer<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => null)) as (T & { detail?: string; error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.detail || body?.error || `${response.status} ${response.statusText}`);
  }
  return body;
}

/**
 * Fetches an MCPClient's pins.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param mcpclient - The MCPClient.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @returns The pins.
 * @throws Error - With the server's message.
 */
export async function fetchPins(
  sessionContext: SessionContext,
  mcpclient: Pick<MCPClient, "hashedId">,
  signal?: AbortSignal,
): Promise<MCPToolPins> {
  const response = await getDjangoUrl(sessionContext, pinsUrl(mcpclient), signal);
  return answer<MCPToolPins>(response);
}

/**
 * Approves or rejects one of an MCPClient's pins.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param mcpclient - The MCPClient, which the user must own.
 * @param pinId - The pin's id.
 * @param decision - approve or reject.
 * @returns The pin, decided.
 * @throws Error - With the server's message, e.g. for a user who doesn't own the MCPClient.
 */
export async function decidePin(
  sessionContext: SessionContext,
  mcpclient: Pick<MCPClient, "hashedId">,
  pinId: number,
  decision: MCPToolPinDecision,
): Promise<MCPToolPin> {
  const response = await fetchDjangoUrl(sessionContext, decisionUrl(mcpclient, pinId, decision), "{}");
  const envelope = await answer<{ data: MCPToolPin }>(response);
  return envelope.data;
}
