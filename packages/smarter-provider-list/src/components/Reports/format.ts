/**
 * The metrics of a Provider's usage report, which its Reports tab's charts show and its Top 10 ranks by. The rest of
 * a report's formatting is @smarter/common/reports'.
 */
import { gettext } from "@smarter/common";
import type { MetricOption } from "@smarter/common/reports";

/** A number that the trend chart can show, and that the Top 10 ranks by. */
export type Metric = "cost" | "totalTokens" | "requests";

/** The metrics, with their names, in the order the controls offer them. */
export const METRICS: MetricOption<Metric>[] = [
  { value: "cost", label: gettext("Cost") },
  { value: "totalTokens", label: gettext("Tokens") },
  { value: "requests", label: gettext("Calls") },
];
