/**
 * Formatting of a Proxy's usage report: the names of its periods, its rates, its metrics, and its CSV download.
 */
import { currentLanguage, formatCost, formatCount, gettext, interpolate } from "@smarter/common";

import type { ProxyUsagePeriod, ProxyUsageReport, ProxyUsageTotals } from "../../contract.gen";

/** A report's granularity: the length of each of its periods. */
export type Granularity = NonNullable<ProxyUsageReport["granularity"]>;

/** A number that the trend chart can show. */
export type Metric = "cost" | "totalTokens" | "requests" | "errors";

/** The granularities, with their names, in the order the control offers them. */
export const GRANULARITIES: { value: Granularity; label: string }[] = [
  { value: "day", label: gettext("Day") },
  { value: "week", label: gettext("Week") },
  { value: "month", label: gettext("Month") },
  { value: "year", label: gettext("Year") },
];

/** The metrics, with their names, in the order the control offers them. */
export const METRICS: { value: Metric; label: string }[] = [
  { value: "cost", label: gettext("Cost") },
  { value: "totalTokens", label: gettext("Tokens") },
  { value: "requests", label: gettext("Requests") },
  { value: "errors", label: gettext("Errors") },
];

/** A day of the report, YYYY-MM-DD, as a Date at midnight UTC: the report's days are UTC days. */
function utcDay(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

/** A day, formatted in UTC with the given options, in the console's language. */
function formatDay(day: string, options: Intl.DateTimeFormatOptions): string {
  const formatter = new Intl.DateTimeFormat(currentLanguage(), { ...options, timeZone: "UTC" });
  return formatter.format(utcDay(day));
}

/**
 * A period's short name, for the chart's axis: e.g. "Dec 8" for a day or a week, "Dec 2026" for a month, "2026"
 * for a year.
 */
export function periodLabel(start: string, granularity: Granularity): string {
  if (granularity === "year") return formatDay(start, { year: "numeric" });
  if (granularity === "month") return formatDay(start, { month: "short", year: "numeric" });
  return formatDay(start, { month: "short", day: "numeric" });
}

/** A period's full name, for the table and the tooltip: e.g. "Dec 8, 2026", or "Dec 7 – Dec 13, 2026" for a week. */
export function periodName(period: Pick<ProxyUsagePeriod, "start" | "end">, granularity: Granularity): string {
  if (granularity === "year") return formatDay(period.start, { year: "numeric" });
  if (granularity === "month") return formatDay(period.start, { month: "long", year: "numeric" });
  const full: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };
  if (granularity === "day") return formatDay(period.start, full);
  return interpolate(gettext("%(start)s – %(end)s"), {
    start: formatDay(period.start, { month: "short", day: "numeric" }),
    end: formatDay(period.end, full),
  });
}

/** The share of requests that failed, e.g. "2.5%", or "–" when there were none. */
export function formatErrorRate(totals: Pick<ProxyUsageTotals, "requests" | "errors">): string {
  if (totals.requests === 0) return "–";
  const formatter = new Intl.NumberFormat(currentLanguage(), { style: "percent", maximumFractionDigits: 1 });
  return formatter.format(totals.errors / totals.requests);
}

/** A whole number in full, e.g. "12,345", for the tables. */
export function formatInteger(value: number): string {
  return new Intl.NumberFormat(currentLanguage()).format(value);
}

/** A metric's value, compact, e.g. "$1.25" or "12.3K", for the chart's axis. */
export function formatMetric(metric: Metric, value: number): string {
  if (metric === "cost") return formatCost(value);
  return formatCount(value);
}

/** A metric's value in full, e.g. "$1.25" or "12,345", for the chart's tooltip. */
export function formatMetricInFull(metric: Metric, value: number): string {
  if (metric === "cost") return formatCost(value);
  return formatInteger(value);
}

/** A CSV field, quoted when it holds a comma, a quote or a line break. */
function csvField(value: string | number): string {
  const text = String(value);
  if (!/[",\n\r]/.test(text)) return text;
  const escaped = text.replaceAll('"', '""');
  return `"${escaped}"`;
}

/** The report's periods as CSV, one row per period, with a header row: what the detail table shows. */
export function reportCsv(report: ProxyUsageReport): string {
  const header = [
    "start",
    "end",
    "requests",
    "errors",
    "prompt_tokens",
    "completion_tokens",
    "total_tokens",
    "cost_usd",
  ];
  const lines = [header.join(",")];
  for (const period of report.periods) {
    const row = [
      period.start,
      period.end,
      period.requests,
      period.errors,
      period.promptTokens,
      period.completionTokens,
      period.totalTokens,
      period.cost,
    ];
    lines.push(row.map(csvField).join(","));
  }
  return `${lines.join("\n")}\n`;
}

/** The CSV download's file name, e.g. "openai-usage-day-2026-11-09-2026-12-08.csv". */
export function csvFileName(report: ProxyUsageReport): string {
  return `${report.proxyName}-usage-${report.granularity}-${report.start}-${report.end}.csv`;
}
