/**
 * What the Guardrails reports show, as one string, or null for the summary, so that the console's Reports page can
 * keep it in its query string (?kind=guardrails&id=<choice>), and a view can be linked to:
 *
 * - "12": the detail of the guardrail whose id is 12;
 * - "events": every event;
 * - "awaiting": the events that await review;
 * - "deleted:<name>": the events of the deleted guardrails of a name.
 */

/** The choice that shows every event. */
export const EVENTS_CHOICE = "events";

/** The choice that shows the events that await review. */
export const AWAITING_CHOICE = "awaiting";

/** What the choice of a deleted guardrail's events starts with. */
const DELETED_PREFIX = "deleted:";

/** A view of the reports: the summary, a guardrail's detail, or the events, with their first filters. */
export type GuardrailView =
  | { kind: "summary" }
  | { kind: "detail"; guardrailId: number }
  | { kind: "events"; guardrail: string | null; isAwaiting: boolean };

/** A guardrail of the summary, or of an event: its id, or null if it was deleted, and its name. */
interface NamedGuardrail {
  guardrailId: number | null;
  name: string;
}

/** The choice that shows a guardrail: its detail, or a deleted one's events. */
export function guardrailChoice(guardrail: NamedGuardrail): string {
  if (guardrail.guardrailId === null) return `${DELETED_PREFIX}${guardrail.name}`;
  return String(guardrail.guardrailId);
}

/** The name of the deleted guardrail that a choice is, or null. */
export function deletedName(choice: string): string | null {
  if (!choice.startsWith(DELETED_PREFIX)) return null;
  return choice.slice(DELETED_PREFIX.length);
}

/** The view of a choice. The summary, for one that isn't known, e.g. of a mistyped link. */
export function parseChoice(choice: string | null): GuardrailView {
  if (choice === null) return { kind: "summary" };
  if (choice === EVENTS_CHOICE) return { kind: "events", guardrail: null, isAwaiting: false };
  if (choice === AWAITING_CHOICE) return { kind: "events", guardrail: null, isAwaiting: true };
  if (deletedName(choice)) return { kind: "events", guardrail: choice, isAwaiting: false };
  if (/^\d+$/.test(choice)) return { kind: "detail", guardrailId: Number(choice) };
  return { kind: "summary" };
}

/** The events api's filter of a guardrail's choice, or none. */
export function guardrailFilter(choice: string | null): { guardrail?: number; deletedGuardrail?: string } {
  if (!choice) return {};
  const name = deletedName(choice);
  if (name !== null) return { deletedGuardrail: name };
  return { guardrail: Number(choice) };
}
