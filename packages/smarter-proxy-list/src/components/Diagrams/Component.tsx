/**
 * The Guardrails and Budgets tabs of a Proxy's detail: what its guardrails do to a request and its reply, with a form
 * to try a text, and which budget stops a request first. See the diagrams of @smarter/common.
 */
import { BudgetChecksDiagram, PromptPathDiagram } from "@smarter/common";

import type { ProxyDetailViewProps } from "../../lib/Types";

export function GuardrailsTab({ sessionContext, object: proxy }: ProxyDetailViewProps) {
  return <PromptPathDiagram sessionContext={sessionContext} recordLocator={proxy.recordLocator} />;
}

export function BudgetsTab({ sessionContext, object: proxy }: ProxyDetailViewProps) {
  return <BudgetChecksDiagram sessionContext={sessionContext} recordLocator={proxy.recordLocator} />;
}
