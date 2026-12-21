import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import InterviewProgress from "@/components/InterviewProgress/Component";
import { quizProgress } from "@/mocks/fixtures";

describe("InterviewProgress", () => {
  afterEach(() => vi.useRealTimers());

  it("counts the answered steps, and the minutes left of a timed quiz", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-20T15:00:30+00:00") });
    render(<InterviewProgress progress={quizProgress} />);
    const bar = screen.getByRole("progressbar", { name: "Quiz progress" });
    expect(bar).toHaveValue(1);
    expect(bar).toHaveAttribute("max", "3");
    expect(screen.getByText("1 of 3 answered")).toBeInTheDocument();
    expect(screen.getByText("20 minutes left")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(19 * 60_000));
    expect(screen.getByText("1 minute left")).toBeInTheDocument();
  });

  it.each([
    [{ status: "finished", score: 3, max_score: 4, passed: true }, "You scored 3 of 4 points: you passed."],
    [{ status: "finished", score: 1.5, max_score: 4, passed: false }, "You scored 1.5 of 4 points: you didn't pass."],
    [{ status: "timed_out" }, "Time is up."],
    [{ mode: "survey", status: "finished", deadline: null }, "Thank you: you have finished."],
  ] as const)("says the result of a run that is over: %j", (over, text) => {
    render(<InterviewProgress progress={{ ...quizProgress, ...over }} />);
    expect(screen.getByRole("status")).toHaveTextContent(text);
    expect(screen.getByRole("progressbar")).toHaveValue(3);
    expect(screen.queryByText(/left/)).not.toBeInTheDocument();
  });

  it.each([
    ["order", "Order progress"],
    ["booking", "Booking progress"],
    ["application", "Application progress"],
    ["triage", "Triage progress"],
    ["attestation", "Attestation progress"],
    ["poll", "Poll progress"],
    ["checklist", "Checklist progress"],
  ] as const)("names the progress of a %s", (mode, label) => {
    render(<InterviewProgress progress={{ ...quizProgress, mode, deadline: null }} />);
    expect(screen.getByRole("progressbar", { name: label })).toBeInTheDocument();
  });

  it("names a survey's progress, which has no time limit", () => {
    render(<InterviewProgress progress={{ ...quizProgress, mode: "survey", deadline: null }} />);
    expect(screen.getByRole("progressbar", { name: "Survey progress" })).toBeInTheDocument();
    expect(screen.queryByText(/left/)).not.toBeInTheDocument();
  });
});
