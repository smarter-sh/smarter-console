import { describe, expect, it } from "vitest";

import { answerText, isContentChoice, settleChoices } from "./contentChoice";
import { PAIR_MESSAGE_ID, TOPICS_MESSAGE_ID, pairQuestion, topicsQuestion } from "../mocks/fixtures";

const pairAnswer = (picks: number[]) => ({ smarter_message_id: PAIR_MESSAGE_ID, picks, other: "" });

describe("isContentChoice", () => {
  it("accepts the questions that the chat can display", () => {
    expect(isContentChoice(pairQuestion)).toBe(true);
    expect(isContentChoice(topicsQuestion)).toBe(true);
  });

  it.each([
    null,
    "pair",
    { ...pairQuestion, kind: "ranking" },
    { ...pairQuestion, question: undefined },
    { ...pairQuestion, smarter_message_id: 1 },
    { ...pairQuestion, options: [pairQuestion.options[0]] },
    { ...pairQuestion, options: [null, {}] },
  ])("rejects %j", (value) => expect(isContentChoice(value)).toBe(false));
});

describe("answerText", () => {
  it("says which of a pair the person prefers", () => {
    expect(answerText(pairQuestion, pairAnswer([2]))).toBe("Detailed");
    expect(answerText(pairQuestion, pairAnswer([1, 2]))).toBe("Both: Short, Detailed");
    expect(answerText(pairQuestion, pairAnswer([]))).toBe("Neither of them");
  });

  it("lists the picks of a multiple choice question, with the person's own answer", () => {
    const answer = { smarter_message_id: TOPICS_MESSAGE_ID, picks: [1], other: "Robots" };
    expect(answerText(topicsQuestion, answer)).toBe("Programming, Robots");
  });
});

describe("settleChoices", () => {
  it("answers the question that waits, or skips it, and leaves the others alone", () => {
    const settled = { ...topicsQuestion, status: "answered" as const };
    const choices = [settled, pairQuestion];
    const answer = pairAnswer([1]);
    expect(settleChoices(choices, answer)).toEqual([settled, { ...pairQuestion, status: "answered", answer }]);
    expect(settleChoices(choices)).toEqual([settled, { ...pairQuestion, status: "skipped" }]);
  });
});
