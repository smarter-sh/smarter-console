/**
 * Test fixtures: the A/B test report api's responses, for an LLMClient that tried another model in a split test,
 * and a shorter system role side by side. Stories and tests use them through ./handlers. src/contract.test.ts checks
 * that they match the backend's contract.
 */
import type { SessionContext } from "@smarter/common";

import type { ExperimentReport, ExperimentVariantRow } from "../contract.gen";
import { EXPERIMENT_REPORT_URL } from "../lib/api";

export const sessionContext: SessionContext = {
  ApiUrl: EXPERIMENT_REPORT_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/experiment-reports",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

/** The LLMClient's id. */
export const LLMCLIENT_ID = 7;

/** A variant's row, with every count zero. */
export function makeRow(
  overrides: Partial<ExperimentVariantRow> & Pick<ExperimentVariantRow, "variant">,
): ExperimentVariantRow {
  return {
    weight: null,
    changes: {},
    sessions: 0,
    likes: 0,
    dislikes: 0,
    neutrals: 0,
    likeRate: null,
    score: null,
    pairs: 0,
    preferred: 0,
    controlPreferred: 0,
    both: 0,
    neither: 0,
    noOpinion: 0,
    waiting: 0,
    pValue: null,
    verdict: "too_few",
    ...overrides,
  };
}

/** A split test that variant b, another model, won. Variant c has too few votes. */
export function makeReport(overrides: Partial<ExperimentReport> = {}): ExperimentReport {
  return {
    llmclientId: LLMCLIENT_ID,
    experiment: "models",
    mode: "split",
    running: true,
    experiments: ["models", "brevity"],
    start: null,
    end: null,
    variants: [
      makeRow({
        variant: "a",
        weight: 50,
        sessions: 1,
        likes: 40,
        dislikes: 80,
        neutrals: 20,
        likeRate: 0.2857,
        score: -0.2857,
        verdict: "control",
      }),
      makeRow({
        variant: "b",
        weight: 40,
        changes: { defaultModel: "gpt-4o" },
        sessions: 2,
        likes: 90,
        dislikes: 30,
        neutrals: 10,
        likeRate: 0.6923,
        score: 0.4615,
        pValue: 0.0000001,
        verdict: "better",
      }),
      makeRow({
        variant: "c",
        weight: 10,
        changes: { defaultTemperature: 0.1 },
        sessions: 1,
        likes: 9,
        dislikes: 1,
        likeRate: 0.9,
        score: 0.8,
      }),
    ],
    winner: "b",
    promotion: "spec:\n  config:\n    prompt:\n      defaultModel: gpt-4o\n",
    significanceLevel: 0.05,
    minimum: 100,
    ...overrides,
  };
}

/** A side-by-side test that the LLMClient no longer runs, so its variant's changes are no longer known. */
export function makeSideBySideReport(): ExperimentReport {
  return makeReport({
    experiment: "brevity",
    mode: "sideBySide",
    running: false,
    variants: [
      makeRow({
        variant: "a",
        pairs: 45,
        preferred: 5,
        both: 3,
        neither: 2,
        noOpinion: 4,
        waiting: 1,
        verdict: "control",
      }),
      makeRow({
        variant: "brief",
        pairs: 45,
        preferred: 30,
        controlPreferred: 5,
        both: 3,
        neither: 2,
        noOpinion: 4,
        waiting: 1,
        pValue: 0.000164,
        verdict: "better",
      }),
    ],
    winner: "brief",
    promotion: null,
    minimum: 30,
  });
}

/** A split test that has no winner yet. */
export function makeUndecidedReport(): ExperimentReport {
  return makeReport({
    experiments: ["models"],
    variants: [
      makeRow({ variant: "a", weight: 90, sessions: 3, likes: 3, dislikes: 1, likeRate: 0.75, verdict: "control" }),
      makeRow({ variant: "b", weight: 10, changes: { defaultModel: "gpt-4o" }, sessions: 1, likes: 1, likeRate: 1 }),
    ],
    winner: null,
    promotion: null,
  });
}

/** An LLMClient that never ran an experiment. */
export function makeEmptyReport(): ExperimentReport {
  return makeReport({
    experiment: null,
    mode: null,
    running: false,
    experiments: [],
    variants: [],
    winner: null,
    promotion: null,
  });
}
