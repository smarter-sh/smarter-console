/**
 * The A/B test report api contract: generated from contract/experiment-report.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * This interface was referenced by `SmarterABTestReportApiContract`'s JSON-Schema
 * via the `definition` "JsonValue".
 */
export type JsonValue = unknown;

/**
 * The request and response of an LLMClient's A/B test report. Generated from smarter.apps.frontoffice.llmclient.api.web.experiments.contract; do not edit.
 */
export interface SmarterABTestReportApiContract {
  [k: string]: unknown;
}
/**
 * What an LLMClient's A/B test adds up to, over a range of days.
 *
 * This interface was referenced by `SmarterABTestReportApiContract`'s JSON-Schema
 * via the `definition` "ExperimentReport".
 */
export interface ExperimentReport {
  end: string | null;
  /**
   * The experiment's name, or null for an LLMClient that never ran one.
   */
  experiment: string | null;
  /**
   * Every experiment of the LLMClient that has sessions or pairs, and its current one, by name.
   */
  experiments: string[];
  llmclientId: number;
  /**
   * The fewest votes per variant (split), or answered pairs, ties included (side by side), before a verdict.
   */
  minimum: number;
  mode: ("split" | "sideBySide") | null;
  /**
   * The YAML of the manifest's spec.config.prompt settings that would make the winner the LLMClient's own. Smarter never applies it.
   */
  promotion: string | null;
  /**
   * Whether it is the LLMClient's current experiment.
   */
  running: boolean;
  /**
   * The p-value below which a difference is significant.
   */
  significanceLevel: number;
  start: string | null;
  /**
   * The control first, then each variant.
   */
  variants: ExperimentVariantRow[];
  /**
   * The variant that did significantly better than the control, the best of them if several did, or null.
   */
  winner: string | null;
}
/**
 * One variant's figures, or the control's, and how they compare with the control's.
 *
 * This interface was referenced by `SmarterABTestReportApiContract`'s JSON-Schema
 * via the `definition` "ExperimentVariantRow".
 */
export interface ExperimentVariantRow {
  /**
   * The pairs whose pick was both answers.
   */
  both: number;
  /**
   * The prompt settings that the variant changes, as the manifest names them. Empty for the control, and for an experiment that the LLMClient no longer runs.
   */
  changes: {
    [k: string]: JsonValue;
  };
  /**
   * The pairs whose pick was the control's answer alone.
   */
  controlPreferred: number;
  /**
   * Their dislikes.
   */
  dislikes: number;
  /**
   * likes / (likes + dislikes + neutrals), or null without votes.
   */
  likeRate: number | null;
  /**
   * The likes of the answers in those sessions.
   */
  likes: number;
  /**
   * The pairs whose pick was neither.
   */
  neither: number;
  /**
   * Their votes of no opinion either way.
   */
  neutrals: number;
  /**
   * The pairs that the person had no opinion about.
   */
  noOpinion: number;
  /**
   * How likely a difference from the control at least this large is by chance. Null for the control.
   */
  pValue: number | null;
  /**
   * A side-by-side test's pairs that showed the variant's answer.
   */
  pairs: number;
  /**
   * The pairs whose pick was the variant's answer alone.
   */
  preferred: number;
  /**
   * (likes - dislikes) / (likes + dislikes + neutrals), from -1 to 1, or null without votes. A vote of no opinion counts 0.
   */
  score: number | null;
  /**
   * A split test's sessions that the variant answered.
   */
  sessions: number;
  /**
   * 'a', the control, or the variant's name.
   */
  variant: string;
  verdict: "control" | "better" | "worse" | "no_difference" | "too_few";
  /**
   * The pairs that wait for a pick.
   */
  waiting: number;
  /**
   * A split test's share of new sessions, in percent.
   */
  weight: number | null;
}
/**
 * The query string of the report and the CSV: the experiment, and the range of days.
 *
 * This interface was referenced by `SmarterABTestReportApiContract`'s JSON-Schema
 * via the `definition` "ExperimentReportQuery".
 */
export interface ExperimentReportQuery {
  /**
   * The last day, or none for today.
   */
  end?: string | null;
  /**
   * The experiment's name, or none for the LLMClient's current one.
   */
  experiment?: string | null;
  /**
   * The first day of the sessions or pairs, or none for the first.
   */
  start?: string | null;
}
