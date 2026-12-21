/**
 * How far the person is through the LLMClient's Interview, beneath the chat's header: a progress bar of the steps that
 * they have answered, the time left of a quiz that has a time limit, and, once it is over, its result. An order that
 * takes its items from a Catalog shows its cart beneath the bar (see components/Cart).
 *
 * The platform sends the progress with each prompt's response, and in the session's configuration, so a run that the
 * person left resumes with it. A run's path may skip steps, so its last step may come before the bar is full.
 */
import { useEffect, useState } from "react";

import { gettext, interpolate, ngettext } from "@/lib/i18n";
import Cart from "@/components/Cart";
import { isCart, minutesLeft } from "@/lib/interview";
import type { InterviewMode, InterviewProgress as InterviewProgressType } from "@/types";
import "@/components/InterviewProgress/styles.css";

interface InterviewProgressProps {
  progress: InterviewProgressType;
}

/** How often the time left is counted again. */
const TICK_MS = 15_000;

/** The current time, counted again every TICK_MS while there is a deadline to count down to. */
function useNow(isCounting: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isCounting) return undefined;
    const interval = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, [isCounting]);
  return now;
}

/** The progress bar's name, for a screen reader: what the Interview is, e.g. "Order progress". */
function progressLabel(mode: InterviewMode): string {
  switch (mode) {
    case "quiz":
      return gettext("Quiz progress");
    case "order":
      return gettext("Order progress");
    case "booking":
      return gettext("Booking progress");
    case "application":
      return gettext("Application progress");
    case "triage":
      return gettext("Triage progress");
    case "attestation":
      return gettext("Attestation progress");
    case "poll":
      return gettext("Poll progress");
    case "checklist":
      return gettext("Checklist progress");
    default:
      return gettext("Survey progress");
  }
}

/** Points as a person writes them: 2 rather than 2.0. */
function points(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** What a run that is over says: a quiz's score and whether it passed, or that the survey or the time is over. */
function resultText({ mode, status, score, max_score: maxScore, passed }: InterviewProgressType): string {
  if (status === "timed_out") return gettext("Time is up.");
  if (mode === "quiz" && score != null && maxScore != null) {
    const values = { score: points(score), maxScore: points(maxScore) };
    // Translators: the result of a quiz, e.g. "You scored 3 of 4 points: you passed."
    if (passed) return interpolate(gettext("You scored %(score)s of %(maxScore)s points: you passed."), values);
    // Translators: the result of a quiz, e.g. "You scored 1 of 4 points: you didn't pass."
    return interpolate(gettext("You scored %(score)s of %(maxScore)s points: you didn't pass."), values);
  }
  return gettext("Thank you: you have finished.");
}

function InterviewProgress({ progress }: InterviewProgressProps) {
  const { status, answered, steps, deadline } = progress;
  const isRunning = status === "in_progress";
  const now = useNow(isRunning && !!deadline);
  const total = Math.max(steps, 1);
  const value = isRunning ? Math.min(answered, total) : total;
  const label = progressLabel(progress.mode);
  // Translators: how many steps of a survey or a quiz the person has answered, e.g. "2 of 5 answered".
  const countText = interpolate(gettext("%(answered)s of %(steps)s answered"), { answered, steps });
  const minutes = isRunning && deadline ? minutesLeft(deadline, now) : null;
  return (
    <div className={`smarter-chat-interview-progress smarter-chat-interview-${status}`} role="group" aria-label={label}>
      <progress max={total} value={value} aria-label={label} />
      <div className="smarter-chat-interview-progress-text" role="status">
        {isRunning ? <span>{countText}</span> : <span>{resultText(progress)}</span>}
        {minutes !== null && (
          <span className="smarter-chat-interview-time">
            {interpolate(ngettext("%(count)s minute left", "%(count)s minutes left", minutes), { count: minutes })}
          </span>
        )}
      </div>
      {isRunning && isCart(progress.cart) && <Cart cart={progress.cart} />}
    </div>
  );
}

export default InterviewProgress;
