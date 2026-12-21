import { describe, expect, it } from "vitest";

import { configWithInterview, config, orderProgress, quizProgress } from "@/mocks/fixtures";

import { interviewOf, isCart, isInterviewProgress, minutesLeft } from "./interview";

describe("isInterviewProgress", () => {
  it("accepts the progress that the platform sends", () => {
    expect(isInterviewProgress(quizProgress)).toBe(true);
    expect(isInterviewProgress({ ...quizProgress, mode: "survey", status: "finished" })).toBe(true);
  });

  it.each(["order", "booking", "application", "triage", "attestation", "poll", "checklist"])(
    "accepts the progress of a %s",
    (mode) => expect(isInterviewProgress({ ...quizProgress, mode })).toBe(true),
  );

  it.each([
    null,
    "quiz",
    { ...quizProgress, name: 1 },
    { ...quizProgress, mode: "exam" },
    { ...quizProgress, status: "paused" },
    { ...quizProgress, answered: "1" },
    { ...quizProgress, steps: undefined },
  ])("rejects %j", (value) => expect(isInterviewProgress(value)).toBe(false));
});

describe("isCart", () => {
  it("accepts the cart that the platform sends, and a cart without lines", () => {
    expect(isCart(orderProgress.cart)).toBe(true);
    expect(isCart({ currency: "CAD", subtotal: "0" })).toBe(true);
  });

  const line = orderProgress.cart?.lines?.[0];
  it.each([
    null,
    "cart",
    { currency: "CAD" },
    { currency: "CAD", subtotal: 37.5 },
    { currency: "CAD", subtotal: "1", lines: "none" },
    { currency: "CAD", subtotal: "1", lines: [null] },
    { currency: "CAD", subtotal: "1", lines: [{ ...line, total: 16.75 }] },
    { currency: "CAD", subtotal: "1", lines: [{ ...line, quantity: "1" }] },
  ])("rejects %j", (value) => expect(isCart(value)).toBe(false));
});

describe("interviewOf", () => {
  it("reads the progress of the session's Interview from its configuration", () => {
    expect(interviewOf(configWithInterview)).toEqual(quizProgress);
    expect(interviewOf(config)).toBeNull();
  });
});

describe("minutesLeft", () => {
  const deadline = "2026-12-20T15:20:00+00:00";
  const at = (time: string) => Date.parse(`2026-12-20T${time}+00:00`);

  it("counts the minutes until a deadline, rounded up", () => {
    expect(minutesLeft(deadline, at("15:00:00"))).toBe(20);
    expect(minutesLeft(deadline, at("15:19:01"))).toBe(1);
  });

  it("is 0 once the deadline has passed, or for a deadline that isn't one", () => {
    expect(minutesLeft(deadline, at("15:20:00"))).toBe(0);
    expect(minutesLeft("soon", at("15:00:00"))).toBe(0);
  });
});
