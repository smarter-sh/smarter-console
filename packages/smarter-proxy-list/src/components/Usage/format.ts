/**
 * Formatting of a Proxy's usage report that its Reports tab adds to @smarter/common/reports': its metrics and its
 * error rate.
 */
import { currentLanguage, gettext } from "@smarter/common";
import type { MetricOption } from "@smarter/common/reports";

import type { ProxyUsageTotals } from "../../contract.gen";

/** A number that the trend chart can show, and that the Top 10 ranks by. */
export type Metric = "cost" | "totalTokens" | "requests" | "errors";

/** The metrics, with their names, in the order the controls offer them. */
export const METRICS: MetricOption<Metric>[] = [
  { value: "cost", label: gettext("Cost") },
  { value: "totalTokens", label: gettext("Tokens") },
  { value: "requests", label: gettext("Requests") },
  { value: "errors", label: gettext("Errors") },
];

/** The share of requests that failed, e.g. "2.5%", or "–" when there were none. */
export function formatErrorRate(totals: Pick<ProxyUsageTotals, "requests" | "errors">): string {
  if (totals.requests === 0) return "–";
  const formatter = new Intl.NumberFormat(currentLanguage(), { style: "percent", maximumFractionDigits: 1 });
  return formatter.format(totals.errors / totals.requests);
}
