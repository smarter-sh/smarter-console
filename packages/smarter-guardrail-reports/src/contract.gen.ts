/**
 * The guardrail reports api contract: generated from contract/guardrail-reports.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the guardrail reports: the summary, a guardrail's detail, the events and their review. Generated from smarter.apps.backoffice.guardrail.api.web.reports.contract; do not edit.
 */
export interface SmarterGuardrailReportsApiContract {
  [k: string]: unknown;
}
/**
 * One day's or week's events.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailDetailPeriod".
 */
export interface GuardrailDetailPeriod {
  /**
   * The events that blocked the prompt, or reply. A failClosed guardrail's errors do too.
   */
  blocked: number;
  /**
   * The times that a guardrail failed to run.
   */
  errors: number;
  events: number;
  /**
   * What the guardrails found.
   */
  findings: number;
  /**
   * The findings that a guardrail in monitor mode didn't act on.
   */
  monitored: number;
  redacted: number;
  /**
   * The period's first day. A week starts on Monday.
   */
  start: string;
}
/**
 * The query string of a guardrail's detail.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailDetailQuery".
 */
export interface GuardrailDetailQuery {
  /**
   * The last day. Today, in UTC, by default.
   */
  end?: string | null;
  granularity?: "day" | "week";
  /**
   * The first day. 30 days up to the end by default.
   */
  start?: string | null;
}
/**
 * One guardrail, and its events over a range of days.
 *
 * Each breakdown's events add up to the ``totals``.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailDetailReport".
 */
export interface GuardrailDetailReport {
  action: "log" | "flag" | "redact" | "transform" | "block" | "escalate";
  /**
   * Its events, of any day, that await review.
   */
  awaitingReview: number;
  category:
    | "pii"
    | "secrets"
    | "prompt_injection"
    | "jailbreak"
    | "toxicity"
    | "self_harm"
    | "hallucination"
    | "off_topic"
    | "compliance"
    | "formatting"
    | "custom";
  description: string;
  /**
   * The first day that a range may have: older events are deleted.
   */
  earliest: string;
  end: string;
  granularity: "day" | "week";
  guardrailId: number;
  isActive: boolean;
  /**
   * Its latest event, of any day, or null.
   */
  lastEventAt: string | null;
  mode: "enforce" | "monitor";
  name: string;
  outcomes: GuardrailOutcomeRow[];
  /**
   * Every period of the range, oldest first.
   */
  periods: GuardrailDetailPeriod[];
  scope: "all" | "account" | "own";
  severities: GuardrailSeverityRow[];
  severity: number;
  sources: GuardrailSourceRow[];
  stage: "input" | "output" | "tool" | "both" | "all" | "definition" | "arguments";
  stages: GuardrailStageRow[];
  start: string;
  strategy: "regex" | "keyword" | "detector" | "semantic" | "moderation" | "llm_judge";
  totals: GuardrailEventCounts;
}
/**
 * The events of one outcome.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailOutcomeRow".
 */
export interface GuardrailOutcomeRow {
  /**
   * The events that blocked the prompt, or reply. A failClosed guardrail's errors do too.
   */
  blocked: number;
  disposition: "logged" | "flagged" | "redacted" | "transformed" | "blocked" | "escalated" | "monitored" | "error";
  /**
   * The times that a guardrail failed to run.
   */
  errors: number;
  events: number;
  /**
   * What the guardrails found.
   */
  findings: number;
  /**
   * The findings that a guardrail in monitor mode didn't act on.
   */
  monitored: number;
  redacted: number;
}
/**
 * The events of one severity.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailSeverityRow".
 */
export interface GuardrailSeverityRow {
  /**
   * The events that blocked the prompt, or reply. A failClosed guardrail's errors do too.
   */
  blocked: number;
  /**
   * The times that a guardrail failed to run.
   */
  errors: number;
  events: number;
  /**
   * What the guardrails found.
   */
  findings: number;
  /**
   * The findings that a guardrail in monitor mode didn't act on.
   */
  monitored: number;
  redacted: number;
  severity: number;
}
/**
 * The events of one LLMClient or Proxy.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailSourceRow".
 */
export interface GuardrailSourceRow {
  /**
   * The events that blocked the prompt, or reply. A failClosed guardrail's errors do too.
   */
  blocked: number;
  /**
   * The times that a guardrail failed to run.
   */
  errors: number;
  events: number;
  /**
   * What the guardrails found.
   */
  findings: number;
  /**
   * Null for events whose source was deleted.
   */
  kind: ("llmclient" | "proxy") | null;
  /**
   * The findings that a guardrail in monitor mode didn't act on.
   */
  monitored: number;
  name: string;
  redacted: number;
  sourceId: number | null;
}
/**
 * The events of one stage.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailStageRow".
 */
export interface GuardrailStageRow {
  /**
   * The events that blocked the prompt, or reply. A failClosed guardrail's errors do too.
   */
  blocked: number;
  /**
   * The times that a guardrail failed to run.
   */
  errors: number;
  events: number;
  /**
   * What the guardrails found.
   */
  findings: number;
  /**
   * The findings that a guardrail in monitor mode didn't act on.
   */
  monitored: number;
  redacted: number;
  stage: "input" | "output" | "tool" | "both" | "all" | "definition" | "arguments";
}
/**
 * What a set of events adds up to: ``events`` is its ``findings`` and its ``errors``.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailEventCounts".
 */
export interface GuardrailEventCounts {
  /**
   * The events that blocked the prompt, or reply. A failClosed guardrail's errors do too.
   */
  blocked: number;
  /**
   * The times that a guardrail failed to run.
   */
  errors: number;
  events: number;
  /**
   * What the guardrails found.
   */
  findings: number;
  /**
   * The findings that a guardrail in monitor mode didn't act on.
   */
  monitored: number;
  redacted: number;
}
/**
 * A page of events, newest first.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailEventsPage".
 */
export interface GuardrailEventsPage {
  /**
   * The events that await review, of every page, whatever the filters.
   */
  awaitingReview: number;
  events: GuardrailReportEvent[];
  /**
   * The next page's ``before``, or null on the last page.
   */
  nextCursor: number | null;
  scope: "all" | "account" | "own";
}
/**
 * One event: what a guardrail did to a prompt or reply.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailReportEvent".
 */
export interface GuardrailReportEvent {
  action: "log" | "flag" | "redact" | "transform" | "block" | "escalate";
  awaitingReview: boolean;
  /**
   * Whether the user may mark it as reviewed: an administrator of its account, or a superuser.
   */
  canReview: boolean;
  category:
    | "pii"
    | "secrets"
    | "prompt_injection"
    | "jailbreak"
    | "toxicity"
    | "self_harm"
    | "hallucination"
    | "off_topic"
    | "compliance"
    | "formatting"
    | "custom";
  confidence: number | null;
  createdAt: string;
  disposition: "logged" | "flagged" | "redacted" | "transformed" | "blocked" | "escalated" | "monitored" | "error";
  /**
   * Why the guardrail failed to run, if it did.
   */
  error: string | null;
  /**
   * What triggered it, masked for the pii and secrets categories.
   */
  excerpt: string | null;
  /**
   * The guardrail's id, or null if it was deleted.
   */
  guardrailId: number | null;
  guardrailName: string;
  id: number;
  mode: "enforce" | "monitor";
  rationale: string | null;
  reviewed: boolean;
  reviewedAt: string | null;
  /**
   * The reviewer's username, or null if it isn't known.
   */
  reviewedBy: string | null;
  /**
   * The chat session, or null, e.g. for a Proxy.
   */
  sessionKey: string | null;
  severity: number;
  sourceId: number | null;
  /**
   * Null if the source was deleted.
   */
  sourceKind: ("llmclient" | "proxy") | null;
  /**
   * The LLMClient's or Proxy's name, or empty.
   */
  sourceName: string;
  stage: "input" | "output" | "tool" | "both" | "all" | "definition" | "arguments";
  strategy: "regex" | "keyword" | "detector" | "semantic" | "moderation" | "llm_judge";
}
/**
 * The query string of the events.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailEventsQuery".
 */
export interface GuardrailEventsQuery {
  /**
   * The previous page's nextCursor.
   */
  before?: number | null;
  category?:
    | (
        | "pii"
        | "secrets"
        | "prompt_injection"
        | "jailbreak"
        | "toxicity"
        | "self_harm"
        | "hallucination"
        | "off_topic"
        | "compliance"
        | "formatting"
        | "custom"
      )
    | null;
  /**
   * Only those of deleted guardrails of this name.
   */
  deletedGuardrail?: string | null;
  disposition?:
    ("logged" | "flagged" | "redacted" | "transformed" | "blocked" | "escalated" | "monitored" | "error") | null;
  /**
   * Only this guardrail's, by id.
   */
  guardrail?: number | null;
  limit?: number;
  /**
   * Only this LLMClient's, by id.
   */
  llmclient?: number | null;
  /**
   * Only this Proxy's, by id.
   */
  proxy?: number | null;
  review?: ("awaiting" | "reviewed") | null;
}
/**
 * The body of a request to mark events as reviewed.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailReviewRequest".
 */
export interface GuardrailReviewRequest {
  /**
   * @minItems 1
   * @maxItems 200
   */
  eventIds: [number, ...number[]];
}
/**
 * The answer to marking events as reviewed.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailReviewResult".
 */
export interface GuardrailReviewResult {
  /**
   * The events that still await review.
   */
  awaitingReview: number;
  /**
   * The events that weren't reviewed yet, and now are.
   */
  reviewed: number;
}
/**
 * The query string of the summary.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailSummaryQuery".
 */
export interface GuardrailSummaryQuery {
  /**
   * The last day. Today, in UTC, by default.
   */
  end?: string | null;
  /**
   * The first day. 30 days up to the end by default.
   */
  start?: string | null;
}
/**
 * Every guardrail that the user may read, those that never triggered too, and the ``totals`` of their events.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailSummaryReport".
 */
export interface GuardrailSummaryReport {
  /**
   * The rows' awaitingReview, added up.
   */
  awaitingReview: number;
  /**
   * The first day that a range may have: older events are deleted.
   */
  earliest: string;
  end: string;
  /**
   * The guardrails, by name; deleted ones last.
   */
  guardrails: GuardrailSummaryRow[];
  scope: "all" | "account" | "own";
  start: string;
  totals: GuardrailEventCounts;
}
/**
 * One guardrail, and its events over the range.
 *
 * This interface was referenced by `SmarterGuardrailReportsApiContract`'s JSON-Schema
 * via the `definition` "GuardrailSummaryRow".
 */
export interface GuardrailSummaryRow {
  /**
   * Its events, of any day, that await review.
   */
  awaitingReview: number;
  /**
   * The events that blocked the prompt, or reply. A failClosed guardrail's errors do too.
   */
  blocked: number;
  /**
   * Its category, or null if it was deleted.
   */
  category:
    | (
        | "pii"
        | "secrets"
        | "prompt_injection"
        | "jailbreak"
        | "toxicity"
        | "self_harm"
        | "hallucination"
        | "off_topic"
        | "compliance"
        | "formatting"
        | "custom"
      )
    | null;
  /**
   * The times that a guardrail failed to run.
   */
  errors: number;
  events: number;
  /**
   * What the guardrails found.
   */
  findings: number;
  /**
   * Its id, or null if it was deleted.
   */
  guardrailId: number | null;
  /**
   * Whether it runs, or null if it was deleted.
   */
  isActive: boolean | null;
  /**
   * Its latest event, of any day, or null if it has none.
   */
  lastEventAt: string | null;
  /**
   * Its mode, or null if it was deleted.
   */
  mode: ("enforce" | "monitor") | null;
  /**
   * The findings that a guardrail in monitor mode didn't act on.
   */
  monitored: number;
  /**
   * Its name, which its events keep if it is deleted.
   */
  name: string;
  redacted: number;
}
