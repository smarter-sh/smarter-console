/**
 * Test fixtures: the Interview reports api's responses, for a pizza order. Stories and tests use them through
 * ./handlers. src/contract.test.ts checks that they match the backend's contract.
 */
import type { SessionContext } from "@smarter/common";

import type { InterviewReport, InterviewRun, InterviewRunsPage } from "../contract.gen";
import { INTERVIEW_REPORTS_URL } from "../lib/api";

export const sessionContext: SessionContext = {
  ApiUrl: INTERVIEW_REPORTS_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/interview-reports",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

/** The Interview's id. */
export const INTERVIEW_ID = 12;

/** An order's report: three runs, two of which ended with an order. */
export function makeReport(overrides: Partial<InterviewReport> = {}): InterviewReport {
  return {
    interviewId: INTERVIEW_ID,
    name: "pizza_order",
    mode: "order",
    scope: "interview",
    start: null,
    end: null,
    runs: { started: 3, inProgress: 1, finished: 2, timedOut: 0, submitted: 2, rejected: 0 },
    steps: [
      {
        step: "pizzas",
        type: "multipleChoice",
        prompt: "Which pizzas would you like?",
        answers: 2,
        options: [
          { text: "Margherita", picks: 2 },
          { text: "Pepperoni", picks: 1 },
        ],
        written: 0,
      },
      {
        step: "address",
        type: "field",
        prompt: "Where should we deliver it?",
        answers: 2,
        options: [],
        written: 2,
      },
    ],
    quiz: null,
    order: {
      currency: "EUR",
      orders: 2,
      total: 39,
      items: [
        { item: "Margherita", quantity: 2, total: 25 },
        { item: "Pepperoni", quantity: 1, total: 14 },
      ],
    },
    routes: [],
    failures: [],
    llmclients: [{ name: "pizzeria", runs: 3 }],
    ...overrides,
  };
}

/** A quiz's report, with its scores. */
export function makeQuizReport(): InterviewReport {
  return makeReport({
    name: "python_basics",
    mode: "quiz",
    runs: { started: 4, inProgress: 0, finished: 3, timedOut: 1, submitted: 0, rejected: 0 },
    steps: [
      {
        step: "lists",
        type: "multipleChoice",
        prompt: "What does len([1, 2, 3]) return?",
        answers: 4,
        options: [
          { text: "3", picks: 3 },
          { text: "2", picks: 1 },
        ],
        written: 0,
      },
    ],
    quiz: { graded: 4, passed: 3, failed: 1, averagePercent: 68.8 },
    order: null,
    llmclients: [{ name: "python_tutor", runs: 4 }],
  });
}

/** A run that ended with an order. */
export function makeRun(id: number, overrides: Partial<InterviewRun> = {}): InterviewRun {
  return {
    id,
    llmclient: "pizzeria",
    startedAt: "2026-12-20T10:00:00Z",
    finishedAt: "2026-12-20T10:03:00Z",
    status: "finished",
    attempt: 1,
    user: "",
    score: null,
    maxScore: null,
    passed: null,
    answers: [
      { step: "pizzas", question: "Which pizzas would you like?", picks: ["Margherita"], other: "", value: "" },
      {
        step: "address",
        question: "Where should we deliver it?",
        picks: [],
        other: "1 Example Street",
        value: "1 Example Street, Springfield, IL 62701, US",
      },
    ],
    orderTotal: 12.5,
    route: "",
    submission: "accepted",
    ...overrides,
  };
}

/** The first page of runs: one in progress, and one finished, with a next page. */
export function makeRunsPage(): InterviewRunsPage {
  return {
    scope: "interview",
    runs: [
      makeRun(3, { status: "in_progress", finishedAt: null, answers: [], orderTotal: null, submission: "" }),
      makeRun(2),
    ],
    nextCursor: 2,
  };
}

/** The last page of runs. */
export function makeLastRunsPage(): InterviewRunsPage {
  return { scope: "interview", runs: [makeRun(1, { orderTotal: 26.5 })], nextCursor: null };
}
