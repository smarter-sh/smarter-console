/**
 * The words of the Interview reports: the names of a run's status and of a report's scope, and how amounts are
 * written. Each is a function, so that gettext() runs when the report renders, in the person's language.
 */
import { currentLanguage, gettext } from "@smarter/common";

import type { InterviewReport, InterviewRun } from "../contract.gen";

/** Who a report counts the runs of: every run, the Interview owner's, or the reader's own LLMClients'. */
type InterviewReportScope = InterviewReport["scope"];

/** Where a run stands. */
type InterviewRunStatus = InterviewRun["status"];

/** The name of a run's status. */
export function statusName(status: InterviewRunStatus): string {
  const names: Record<InterviewRunStatus, string> = {
    in_progress: gettext("In progress"),
    finished: gettext("Finished"),
    timed_out: gettext("Timed out"),
  };
  return names[status];
}

/** What a report's scope means, or empty for every run. */
export function scopeNote(scope: InterviewReportScope): string {
  if (scope === "llmclients") return gettext("The runs of your own LLMClients.");
  return "";
}

/** An amount in a currency, e.g. "€37.50". */
export function formatMoney(amount: number, currency: string): string {
  const formatter = new Intl.NumberFormat(currentLanguage(), { style: "currency", currency });
  return formatter.format(amount);
}

/** A percent, e.g. "62.5%", from a number of percent, e.g. 62.5. */
export function formatPercent(percent: number): string {
  const formatter = new Intl.NumberFormat(currentLanguage(), { style: "percent", maximumFractionDigits: 1 });
  return formatter.format(percent / 100);
}

/** Whether a run passed: "Passed", "Failed", or empty for a run without a result. */
export function passedName(passed: boolean | null | undefined): string {
  if (passed === true) return gettext("Passed");
  if (passed === false) return gettext("Failed");
  return "";
}
