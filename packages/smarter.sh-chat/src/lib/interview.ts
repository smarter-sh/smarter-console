/**
 * The LLMClient's Interview, a survey or a quiz that the chat holds before it chats freely: its manifest's
 * spec.config.interview. The platform asks its steps as questions (see lib/contentChoice.ts), and says with each
 * prompt's response how far the person is through it.
 */
import type { ChatConfig, InterviewProgress } from "../types";

/** The statuses of a run through an Interview. */
const STATUSES = new Set(["in_progress", "finished", "timed_out"]);

/** Whether a value from the platform is an Interview's progress that the chat can display. */
export function isInterviewProgress(value: unknown): value is InterviewProgress {
  if (!value || typeof value !== "object") return false;
  const progress = value as Record<string, unknown>;
  if (typeof progress.name !== "string") return false;
  if (progress.mode !== "survey" && progress.mode !== "quiz") return false;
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
