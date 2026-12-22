/**
 * The api of the diagrams of a resource: smarter.apps.backoffice.dashboard.diagrams in the Smarter backend, which works out each
 * picture from the platform's own rules. Its requests and responses are the contract's types (./contract.gen.ts).
 *
 * - GET prompt-path/: what happens to a prompt, of an LLMClient or a Proxy. POST a text to it, to see what its
 *   guardrails do to that text.
 * - GET budgets/: which budget stops a prompt first, of an LLMClient or a Proxy.
 * - GET change-reach/: what a change reaches, of any resource.
 */
import fetchDjangoUrl, { getDjangoUrl, jsonAnswer } from "../../lib/django";
import type { SessionContext } from "../../lib/Types";
import type { BudgetChecks, ChangeReach, PromptPath, TriedText, TryResult } from "./contract.gen";

/** The url of the diagrams' api. */
export const DIAGRAMS_URL = "/api/web/dashboard/diagrams/";

/** The diagrams, by the last part of their urls. */
export type DiagramName = "prompt-path" | "budgets" | "change-reach";

/** Who pays for the prompts that the budgets diagram is of. */
export type Payer = BudgetChecks["payer"];

/** The url of a diagram of a resource, whose record locator is e.g. llmclient-rMTAwMDAyMgx. */
export function diagramUrl(recordLocator: string, diagram: DiagramName): string {
  return `${DIAGRAMS_URL}${encodeURIComponent(recordLocator)}/${diagram}/`;
}

/** The key of a diagram in the console's cache of api responses. */
export function diagramQueryKey(recordLocator: string, diagram: DiagramName) {
  return ["smarter-diagram", recordLocator, diagram] as const;
}

/** What happens to a prompt. */
export async function fetchPromptPath(
  sessionContext: SessionContext,
  recordLocator: string,
  signal?: AbortSignal,
): Promise<PromptPath> {
  const response = await getDjangoUrl(sessionContext, diagramUrl(recordLocator, "prompt-path"), signal);
  return jsonAnswer<PromptPath>(response);
}

/** What the guardrails do to a text. The text goes nowhere but to the api, and is never logged. */
export async function tryText(
  sessionContext: SessionContext,
  recordLocator: string,
  tried: TriedText,
): Promise<TryResult> {
  const response = await fetchDjangoUrl(
    sessionContext,
    diagramUrl(recordLocator, "prompt-path"),
    JSON.stringify(tried),
  );
  return jsonAnswer<TryResult>(response);
}

/** The budgets that a prompt must respect. */
export async function fetchBudgetChecks(
  sessionContext: SessionContext,
  recordLocator: string,
  payer: Payer,
  signal?: AbortSignal,
): Promise<BudgetChecks> {
  const url = `${diagramUrl(recordLocator, "budgets")}?payer=${payer}`;
  const response = await getDjangoUrl(sessionContext, url, signal);
  return jsonAnswer<BudgetChecks>(response);
}

/** What a change to a resource reaches. */
export async function fetchChangeReach(
  sessionContext: SessionContext,
  recordLocator: string,
  signal?: AbortSignal,
): Promise<ChangeReach> {
  const response = await getDjangoUrl(sessionContext, diagramUrl(recordLocator, "change-reach"), signal);
  return jsonAnswer<ChangeReach>(response);
}
