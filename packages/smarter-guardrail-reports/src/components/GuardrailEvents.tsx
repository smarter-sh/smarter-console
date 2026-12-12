/**
 * GuardrailEvents React Component
 *
 * The events of every guardrail (./EventsList), newest first, with a Guardrail filter: the guardrails of the summary,
 * the deleted ones too, which have no detail of their own.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - initialGuardrail (string | null): The guardrail that the events are filtered by at first, as lib/choices writes
 *   it: an id, or a deleted guardrail's name.
 * - isAwaiting (boolean): Whether only the events that await review are shown at first.
 * - onChoose ((choice: string | null) => void): Opens a guardrail, or returns to the summary.
 *
 * Usage:
 * <GuardrailEvents sessionContext={sessionContext} initialGuardrail={null} isAwaiting onChoose={setChoice} />
 */
import { gettext, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { BackButton } from "@smarter/common/reports";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { fetchGuardrailSummary, GUARDRAIL_REPORTS_QUERY_KEY } from "../lib/api";
import { deletedName, guardrailChoice } from "../lib/choices";
import { type EventSource } from "../lib/reports";

import { EventsList } from "./EventsList";

export interface GuardrailEventsProps {
  sessionContext: SessionContext;
  initialGuardrail: string | null;
  isAwaiting: boolean;
  onChoose: (choice: string | null) => void;
}

interface GuardrailFilterProps {
  sessionContext: SessionContext;
  value: string | null;
  onChange: (guardrail: string | null) => void;
}

/** The Guardrail filter: every guardrail of the summary. */
function GuardrailFilter({ sessionContext, value, onChange }: GuardrailFilterProps) {
  const id = useId();
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [GUARDRAIL_REPORTS_QUERY_KEY, "summary", null, null],
      queryFn: ({ signal }) => fetchGuardrailSummary(sessionContext, {}, signal),
    },
    queryClient,
  );
  const options = (query.data?.guardrails ?? []).map((row) => ({ value: guardrailChoice(row), label: row.name }));
  // the chosen guardrail is offered even while the summary loads, or if it fails.
  if (value !== null && !options.some((option) => option.value === value)) {
    options.push({ value, label: deletedName(value) ?? value });
  }
  return (
    <div className="smarter-report-control">
      <label htmlFor={id}>{gettext("Guardrail")}</label>
      <select
        id={id}
        className="form-select form-select-sm"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
      >
        <option value="">{gettext("All")}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function GuardrailEvents({ sessionContext, initialGuardrail, isAwaiting, onChoose }: GuardrailEventsProps) {
  const [guardrail, setGuardrail] = useState(initialGuardrail);
  const [source, setSource] = useState<EventSource | null>(null);
  return (
    <div id="guardrail-events-report">
      <BackButton label={gettext("Back to the guardrails")} onBack={() => onChoose(null)} />
      <section className="smarter-reports" aria-label={gettext("Guardrail events")}>
        <h3 className="smarter-report-title">{gettext("Guardrail events")}</h3>
        <EventsList
          sessionContext={sessionContext}
          guardrail={guardrail}
          initialReview={isAwaiting ? "awaiting" : null}
          source={source}
          onSelectSource={setSource}
          onSelectGuardrail={onChoose}
          filter={<GuardrailFilter sessionContext={sessionContext} value={guardrail} onChange={setGuardrail} />}
        />
      </section>
    </div>
  );
}

export default GuardrailEvents;
