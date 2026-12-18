/**
 * The names of a guardrail's and an event's fields, in the console's language. The tests check that each value of the
 * contract has one.
 */
import { gettext, interpolate } from "@smarter/common";

import type { GuardrailDetailReport, GuardrailReportEvent, GuardrailSummaryRow } from "../contract.gen";

export type Category = GuardrailReportEvent["category"];
export type Disposition = GuardrailReportEvent["disposition"];
export type Stage = GuardrailReportEvent["stage"];
export type Strategy = GuardrailReportEvent["strategy"];
export type Action = GuardrailReportEvent["action"];
export type Mode = GuardrailReportEvent["mode"];
export type SourceKind = NonNullable<GuardrailReportEvent["sourceKind"]>;
export type Scope = GuardrailDetailReport["scope"];

/** The categories' names, in the order that the filter offers them. */
export function categoryNames(): Record<Category, string> {
  return {
    pii: gettext("Personal information"),
    secrets: gettext("Secrets"),
    prompt_injection: gettext("Prompt injection"),
    jailbreak: gettext("Jailbreak"),
    toxicity: gettext("Toxicity"),
    self_harm: gettext("Self-harm"),
    hallucination: gettext("Hallucination"),
    off_topic: gettext("Off topic"),
    compliance: gettext("Compliance"),
    formatting: gettext("Formatting"),
    custom: gettext("Custom"),
  };
}

/** The outcomes' names, in the order that the filter offers them. */
export function dispositionNames(): Record<Disposition, string> {
  return {
    blocked: gettext("Blocked"),
    redacted: gettext("Redacted"),
    transformed: gettext("Transformed"),
    escalated: gettext("Escalated"),
    flagged: gettext("Flagged"),
    logged: gettext("Logged"),
    monitored: gettext("Monitored"),
    error: gettext("Error"),
  };
}

/** The theme's badge of each outcome. */
export const DISPOSITION_BADGES: Record<Disposition, string> = {
  blocked: "badge-light-danger",
  redacted: "badge-light-primary",
  transformed: "badge-light-primary",
  escalated: "badge-light-warning",
  flagged: "badge-light-warning",
  logged: "badge-light-info",
  monitored: "badge-light-info",
  error: "badge-light-danger",
};

/** The stages' names: what the guardrail screened. */
export function stageNames(): Record<Stage, string> {
  return {
    input: gettext("Prompt"),
    output: gettext("Reply"),
    tool: gettext("Tool result"),
    both: gettext("Prompt and reply"),
    all: gettext("Prompt, tool results and reply"),
    definition: gettext("MCP tool definitions"),
    arguments: gettext("Tool call arguments"),
  };
}

/** The strategies' names. */
export function strategyNames(): Record<Strategy, string> {
  return {
    regex: gettext("Regular expression"),
    keyword: gettext("Keywords"),
    detector: gettext("Detector"),
    semantic: gettext("Semantic similarity"),
    moderation: gettext("Moderation model"),
    llm_judge: gettext("LLM judge"),
  };
}

/** The actions' names: what the guardrail does when it finds something. */
export function actionNames(): Record<Action, string> {
  return {
    log: gettext("Log"),
    flag: gettext("Flag"),
    redact: gettext("Redact"),
    transform: gettext("Transform"),
    block: gettext("Block"),
    escalate: gettext("Escalate"),
  };
}

/** The kinds of sources: what a guardrail screened a prompt of. */
export function sourceKindNames(): Record<SourceKind, string> {
  return { llmclient: gettext("LLMClient"), proxy: gettext("Proxy") };
}

/** What a guardrail does now: it enforces, only monitors, or doesn't run, or it was deleted. */
export function statusName(guardrail: Pick<GuardrailSummaryRow, "guardrailId" | "isActive" | "mode">): string {
  if (guardrail.guardrailId === null) return gettext("Deleted");
  if (!guardrail.isActive) return gettext("Inactive");
  if (guardrail.mode === "monitor") return gettext("Monitoring");
  return gettext("Enforcing");
}

/** The name of a source, with its kind, or what stands in for a deleted one. */
export function sourceName(kind: SourceKind | null, name: string): string {
  if (kind === null) return gettext("(deleted)");
  return interpolate(gettext("%(name)s (%(kind)s)"), { name, kind: sourceKindNames()[kind] });
}

/** Whose events a user sees, in a sentence, or "" for a superuser, who sees them all. */
export function scopeNote(scope: Scope): string {
  if (scope === "own") return gettext("Only the events of your own LLMClients and Proxies.");
  if (scope === "account") return gettext("Only the events of your account's LLMClients, Proxies and requests.");
  return "";
}

/** Why a guardrail report's range starts no earlier than a day: the backend deletes older events. */
export function earliestNote(earliest: string): string {
  return interpolate(gettext("Older events are deleted, so a range starts no earlier than %(earliest)s."), {
    earliest,
  });
}
