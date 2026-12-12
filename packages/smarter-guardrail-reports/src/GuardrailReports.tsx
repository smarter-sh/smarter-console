/**
 * GuardrailReports React Component
 *
 * The Guardrails reports: the summary (./components/GuardrailSummary), and, once one is chosen, a guardrail's detail
 * (./components/GuardrailDetail) or the events (./components/GuardrailEvents). The console's Reports page renders it
 * for its Guardrails subject, and keeps the choice in its query string, by passing choice and onChoose; on its own, it
 * keeps the choice itself.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - choice (string | null, optional): What is shown, as lib/choices writes it; null for the summary.
 * - onChoose ((choice: string | null) => void, optional): Chooses what is shown.
 *
 * Usage:
 * <GuardrailReports sessionContext={sessionContext} />
 */
import { type SessionContext } from "@smarter/common";
import { useState } from "react";

import { GuardrailDetail } from "./components/GuardrailDetail";
import { GuardrailEvents } from "./components/GuardrailEvents";
import { GuardrailSummary } from "./components/GuardrailSummary";
import { parseChoice } from "./lib/choices";

export interface GuardrailReportsProps {
  sessionContext: SessionContext;
  choice?: string | null;
  onChoose?: (choice: string | null) => void;
}

export function GuardrailReports({ sessionContext, choice, onChoose }: GuardrailReportsProps) {
  const [ownChoice, setOwnChoice] = useState<string | null>(null);
  const isControlled = onChoose !== undefined;
  const choose = isControlled ? onChoose : setOwnChoice;
  const view = parseChoice(isControlled ? (choice ?? null) : ownChoice);
  if (view.kind === "detail") {
    return (
      <GuardrailDetail sessionContext={sessionContext} guardrailId={view.guardrailId} onBack={() => choose(null)} />
    );
  }
  if (view.kind === "events") {
    return (
      <GuardrailEvents
        sessionContext={sessionContext}
        initialGuardrail={view.guardrail}
        isAwaiting={view.isAwaiting}
        onChoose={choose}
      />
    );
  }
  return <GuardrailSummary sessionContext={sessionContext} onChoose={choose} />;
}

export default GuardrailReports;
