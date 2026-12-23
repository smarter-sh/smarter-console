/**
 * The Interview reports api contract: generated from contract/interview-reports.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the Interview reports: an Interview's report and a page of its runs. Generated from smarter.apps.frontoffice.interview.api.web.reports.contract; do not edit.
 */
export interface SmarterInterviewReportsApiContract {
  [k: string]: unknown;
}
/**
 * How many of a checklist's runs failed a check.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewFailureRow".
 */
export interface InterviewFailureRow {
  /**
   * What it checks.
   */
  check: string;
  failures: number;
  /**
   * The check's name.
   */
  step: string;
}
/**
 * How many runs an LLMClient had.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewLLMClientRow".
 */
export interface InterviewLLMClientRow {
  name: string;
  runs: number;
}
/**
 * How many people picked an option.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewOptionCount".
 */
export interface InterviewOptionCount {
  picks: number;
  /**
   * The option, as the person saw it.
   */
  text: string;
}
/**
 * One item of an order's menu, over every order.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewOrderItem".
 */
export interface InterviewOrderItem {
  item: string;
  quantity: number;
  total: number;
}
/**
 * What the orders add up to.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewOrderSummary".
 */
export interface InterviewOrderSummary {
  /**
   * The ISO 4217 code of the prices.
   */
  currency: string;
  /**
   * Each item, most ordered first.
   */
  items: InterviewOrderItem[];
  orders: number;
  /**
   * The sum of the orders' totals.
   */
  total: number;
}
/**
 * What a quiz's ended runs scored.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewQuizSummary".
 */
export interface InterviewQuizSummary {
  /**
   * The average score, as a percent of the points of the steps that each run asked.
   */
  averagePercent: number | null;
  failed: number;
  /**
   * The runs with a score.
   */
  graded: number;
  passed: number;
}
/**
 * What an Interview's runs add up to, over a range of days.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewReport".
 */
export interface InterviewReport {
  end: string | null;
  /**
   * A checklist's failed checks, most failed first.
   */
  failures: InterviewFailureRow[];
  interviewId: number;
  /**
   * The LLMClients that ran it, most runs first.
   */
  llmclients: InterviewLLMClientRow[];
  /**
   * The Interview's mode, e.g. quiz.
   */
  mode: string;
  name: string;
  /**
   * An order's items and total.
   */
  order: InterviewOrderSummary | null;
  /**
   * A quiz's scores.
   */
  quiz: InterviewQuizSummary | null;
  /**
   * A triage's outcomes, most reached first.
   */
  routes: InterviewRouteRow[];
  runs: InterviewRunCounts;
  scope: "all" | "interview" | "llmclients";
  start: string | null;
  /**
   * Each step, in the manifest's order, from the records of the runs that ended.
   */
  steps: InterviewStepRow[];
}
/**
 * How many of a triage's runs reached an outcome.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewRouteRow".
 */
export interface InterviewRouteRow {
  /**
   * The name of the outcome step.
   */
  outcome: string;
  /**
   * The outcome's route.
   */
  route: string;
  runs: number;
}
/**
 * How many runs there were, by where they are, and what their submit tool said.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewRunCounts".
 */
export interface InterviewRunCounts {
  finished: number;
  /**
   * The runs that wait for an answer.
   */
  inProgress: number;
  /**
   * The records that the submit tool refused.
   */
  rejected: number;
  /**
   * Every run of the range.
   */
  started: number;
  /**
   * The records that the submit tool accepted.
   */
  submitted: number;
  /**
   * The quiz runs that ran out of time.
   */
  timedOut: number;
}
/**
 * What the records say about one step.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewStepRow".
 */
export interface InterviewStepRow {
  /**
   * The records that answer it.
   */
  answers: number;
  /**
   * Each option that was picked, most picked first.
   */
  options: InterviewOptionCount[];
  /**
   * The step's question, as its manifest writes it.
   */
  prompt: string;
  /**
   * The step's name.
   */
  step: string;
  /**
   * The step's type, e.g. multipleChoice.
   */
  type: string;
  /**
   * The answers that the person wrote: a field, a text, a note.
   */
  written: number;
}
/**
 * The query string of the report and the CSV: the range of days of the runs' start.
 *
 * Each end is optional.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewReportQuery".
 */
export interface InterviewReportQuery {
  /**
   * The last day, or none for today.
   */
  end?: string | null;
  /**
   * The first day, or none for the first run.
   */
  start?: string | null;
}
/**
 * One run, and its record.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewRun".
 */
export interface InterviewRun {
  /**
   * Empty until the run ends.
   */
  answers: InterviewRunAnswer[];
  /**
   * Which of the person's runs this is, from 1.
   */
  attempt: number;
  finishedAt: string | null;
  id: number;
  /**
   * The name of the LLMClient that ran it.
   */
  llmclient: string;
  maxScore: number | null;
  /**
   * An order's total.
   */
  orderTotal: number | null;
  passed: boolean | null;
  /**
   * A triage's route.
   */
  route: string;
  score: number | null;
  startedAt: string;
  status: "in_progress" | "finished" | "timed_out";
  /**
   * What the submit tool said: accepted, rejected, or empty.
   */
  submission: string;
  /**
   * The hash that stands for a signed-in person on the LLMClient, or empty for an anonymous one.
   */
  user: string;
}
/**
 * The answer to one step, as the run's record keeps it.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewRunAnswer".
 */
export interface InterviewRunAnswer {
  /**
   * What the person wrote.
   */
  other: string;
  /**
   * The options that the person picked.
   */
  picks: string[];
  /**
   * The question, as the person saw it.
   */
  question: string;
  step: string;
  /**
   * A field's typed value, as text: an address on one line, sorted into its parts by the LLM, or a date and time as ISO 8601 with its offset from UTC. Empty for any other answer.
   */
  value: string;
}
/**
 * A page of an Interview's runs, newest first.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewRunsPage".
 */
export interface InterviewRunsPage {
  /**
   * The before of the next page, or null for the last.
   */
  nextCursor: number | null;
  runs: InterviewRun[];
  scope: "all" | "interview" | "llmclients";
}
/**
 * The query string of a page of runs: the range, the page's size, and the run before which it starts.
 *
 * This interface was referenced by `SmarterInterviewReportsApiContract`'s JSON-Schema
 * via the `definition` "InterviewRunsQuery".
 */
export interface InterviewRunsQuery {
  /**
   * The previous page's nextCursor: the runs before this id.
   */
  before?: number | null;
  /**
   * The last day, or none for today.
   */
  end?: string | null;
  /**
   * How many runs the page has.
   */
  limit?: number;
  /**
   * The first day, or none for the first run.
   */
  start?: string | null;
}
