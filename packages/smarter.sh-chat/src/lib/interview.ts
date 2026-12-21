/**
 * The LLMClient's Interview, a survey, a quiz, an order or another of its modes, which the chat holds before it chats
 * freely: its manifest's spec.config.interview. The platform asks its steps as questions (see lib/contentChoice.ts),
 * and says with each prompt's response how far the person is through it, with an order's cart.
 */
import type { ChatConfig, InterviewCart, InterviewMode, InterviewProgress } from "../types";

/** The statuses of a run through an Interview. */
const STATUSES = new Set(["in_progress", "finished", "timed_out"]);

/** The modes of an Interview, as the chat contract lists them. */
const MODES: ReadonlySet<string> = new Set<InterviewMode>([
  "survey",
  "quiz",
  "order",
  "booking",
  "application",
  "triage",
  "attestation",
  "poll",
  "checklist",
]);

/** Whether a value from the platform is an Interview's progress that the chat can display. */
export function isInterviewProgress(value: unknown): value is InterviewProgress {
  if (!value || typeof value !== "object") return false;
  const progress = value as Record<string, unknown>;
  if (typeof progress.name !== "string") return false;
  if (!MODES.has(progress.mode as string)) return false;
  if (!STATUSES.has(progress.status as string)) return false;
  return typeof progress.answered === "number" && typeof progress.steps === "number";
}

/** How far the person is through the session's Interview, from its configuration, or null if it has none. */
export function interviewOf(config: ChatConfig): InterviewProgress | null {
  const progress = config.history?.interview;
  return isInterviewProgress(progress) ? progress : null;
}

/** The minutes left until a deadline in ISO 8601, rounded up, at the time now. 0 once it has passed, or if it isn't one. */
export function minutesLeft(deadline: string, now: number): number {
  const milliseconds = Date.parse(deadline) - now;
  if (Number.isNaN(milliseconds) || milliseconds <= 0) return 0;
  return Math.ceil(milliseconds / 60_000);
}

/**
 * Whether a value from the platform is a cart that the chat can display: its currency and subtotal, and lines whose
 * names, quantities and totals are there. A cart that isn't one is left out, and the progress shown without it.
 */
export function isCart(value: unknown): value is InterviewCart {
  if (!value || typeof value !== "object") return false;
  const cart = value as Record<string, unknown>;
  if (typeof cart.currency !== "string" || typeof cart.subtotal !== "string") return false;
  const lines = cart.lines ?? [];
  if (!Array.isArray(lines)) return false;
  return lines.every((line: unknown) => {
    if (!line || typeof line !== "object") return false;
    const fields = line as Record<string, unknown>;
    return typeof fields.name === "string" && typeof fields.quantity === "number" && typeof fields.total === "string";
  });
}
