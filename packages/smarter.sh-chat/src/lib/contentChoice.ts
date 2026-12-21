/**
 * The LLM's questions that have options to pick from: a pair of things to compare, or a multiple choice question. The
 * steps of an LLMClient's Interview, a survey or a quiz, are questions too, which also ask for a rating, a text in the
 * person's own words, or show content to read.
 *
 * The platform pauses a prompt for one, and the session's next prompt answers it. That prompt is an ordinary message,
 * which says in words what the person picked, with the answer beside it. Any other message skips the question, except
 * for a text question, which the person's next message answers.
 */
import { gettext, interpolate } from "./i18n";
import type { ContentChoice, ContentChoiceAnswer } from "../types";

/** Whether a value from the platform is a question that this version of the chat can display. */
export function isContentChoice(value: unknown): value is ContentChoice {
  if (!value || typeof value !== "object") return false;
  const choice = value as Record<string, unknown>;
  if (!KINDS.has(choice.kind as string)) return false;
  if (typeof choice.smarter_message_id !== "string" || typeof choice.question !== "string") return false;
  if (!Array.isArray(choice.options)) return false;
  // a text and a content have no options. The others have at least two, and a rating's are its numbers.
  const hasOptions = choice.kind !== "text" && choice.kind !== "content";
  if (hasOptions && choice.options.length < 2) return false;
  return choice.options.every((option) => typeof (option as { title?: unknown } | null)?.title === "string");
}

/** The kinds of question that this version of the chat can display. */
const KINDS = new Set(["pair", "multiple_choice", "rating", "text", "content"]);

/** The person's message that gives an answer in words: the titles of their picks, and what they wrote themselves. */
export function answerText(choice: ContentChoice, { picks, other }: ContentChoiceAnswer): string {
  // Translators: the person's message after reading a step of a survey or a quiz that asks nothing.
  if (choice.kind === "content") return gettext("Continue");
  if (choice.kind === "text") return other ?? "";
  const titles = picks.map((number) => choice.options[number - 1]?.title ?? "");
  if (choice.kind === "pair" && titles.length === 0) return gettext("Neither of them");
  if (choice.kind === "pair" && titles.length === 2) {
    // Translators: the person's answer to which of two things they prefer, e.g. "Both: Sea, Snow".
    return interpolate(gettext("Both: %(options)s"), { options: titles.join(", ") });
  }
  if (other) titles.push(other);
  return titles.join(", ");
}

/**
 * The session's questions after the person sent a message: the one that waited is answered, if the message answers it,
 * or else skipped.
 */
/** The question that waits for its answer in the person's own words, if one does. */
export function waitingText(choices: ContentChoice[]): ContentChoice | undefined {
  return choices.find((choice) => choice.status === "waiting" && choice.kind === "text");
}

export function settleChoices(choices: ContentChoice[], answer?: ContentChoiceAnswer): ContentChoice[] {
  return choices.map((choice) => {
    if (choice.status !== "waiting") return choice;
    if (answer?.smarter_message_id === choice.smarter_message_id) return { ...choice, status: "answered", answer };
    return { ...choice, status: "skipped" };
  });
}
