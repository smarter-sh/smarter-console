import { describe, expect, it } from "vitest";

import { answerText, isContentChoice, settleChoices, waitingText } from "./contentChoice";
import {
  PAIR_MESSAGE_ID,
  TOPICS_MESSAGE_ID,
  listsStep,
  loopStep,
  pairQuestion,
  ratingStep,
  topicsQuestion,
  welcomeStep,
} from "../mocks/fixtures";

const pairAnswer = (picks: number[]) => ({ smarter_message_id: PAIR_MESSAGE_ID, picks, other: "" });

describe("isContentChoice", () => {
  it("accepts the questions that the chat can display", () => {
    expect(isContentChoice(pairQuestion)).toBe(true);
    expect(isContentChoice(topicsQuestion)).toBe(true);
  });

  it("accepts the steps of an Interview: a rating, a text and a content", () => {
    for (const step of [ratingStep, loopStep, welcomeStep]) expect(isContentChoice(step)).toBe(true);
  });

  it.each([
    null,
    "pair",
    { ...pairQuestion, kind: "ranking" },
    { ...pairQuestion, question: undefined },
    { ...pairQuestion, smarter_message_id: 1 },
    { ...pairQuestion, options: [pairQuestion.options[0]] },
    { ...pairQuestion, options: [null, {}] },
    { ...ratingStep, options: [ratingStep.options[0]] },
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

describe("the answers to an Interview's steps", () => {
  it("say what the person did, in words", () => {
    const answer = (picks: number[], other = "") => ({ smarter_message_id: "x", picks, other });
    expect(answerText(ratingStep, answer([4]))).toBe("4");
    expect(answerText(loopStep, answer([], "It repeats code."))).toBe("It repeats code.");
    expect(answerText(welcomeStep, answer([]))).toBe("Continue");
  });
});

describe("waitingText", () => {
  it("finds the text question that waits for the person's message", () => {
    expect(waitingText([listsStep, loopStep])).toBe(loopStep);
    expect(waitingText([listsStep, { ...loopStep, status: "answered" }, ratingStep])).toBeUndefined();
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
