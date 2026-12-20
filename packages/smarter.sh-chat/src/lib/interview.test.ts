import { describe, expect, it } from "vitest";

import { configWithInterview, config, quizProgress } from "@/mocks/fixtures";

import { interviewOf, isInterviewProgress, minutesLeft } from "./interview";

describe("isInterviewProgress", () => {
  it("accepts the progress that the platform sends", () => {
    expect(isInterviewProgress(quizProgress)).toBe(true);
    expect(isInterviewProgress({ ...quizProgress, mode: "survey", status: "finished" })).toBe(true);
  });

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
