/**
 * Formatting of a usage report: the names of its periods, its metrics, and its CSV fields. Shared by the reports of
 * a Proxy's and a Provider's Reports tabs (see ./UsageReports).
 */
import { formatCost, formatCount } from "../components/ApiKeyManager/format";
import { currentLanguage, gettext, interpolate } from "../lib/i18n";

/** A report's granularity: the length of each of its periods. */
export type Granularity = "day" | "week" | "month" | "year";

/** A choice of a metric: its value, the report's field, and its name. */
export interface MetricOption<M extends string> {
  value: M;
  label: string;
}

/** The granularities, with their names, in the order the control offers them. */
export const GRANULARITIES: { value: Granularity; label: string }[] = [
  { value: "day", label: gettext("Day") },
  { value: "week", label: gettext("Week") },
  { value: "month", label: gettext("Month") },
  { value: "year", label: gettext("Year") },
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
export function periodName(period: { start: string; end: string }, granularity: Granularity): string {
  if (granularity === "year") return formatDay(period.start, { year: "numeric" });
  if (granularity === "month") return formatDay(period.start, { month: "long", year: "numeric" });
  const full: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };
  if (granularity === "day") return formatDay(period.start, full);
  return interpolate(gettext("%(start)s – %(end)s"), {
    start: formatDay(period.start, { month: "short", day: "numeric" }),
    end: formatDay(period.end, full),
  });
}

/** The last day, YYYY-MM-DD, of a period that starts on a day, e.g. a week's Sunday. A day's is itself. */
function periodEnd(start: string, granularity: Granularity): string {
  if (granularity === "day") return start;
  const end = utcDay(start);
  if (granularity === "week") end.setUTCDate(end.getUTCDate() + 6);
  // day 0 of the month after is the last of this one.
  if (granularity === "month") end.setUTCMonth(end.getUTCMonth() + 1, 0);
  if (granularity === "year") end.setUTCFullYear(end.getUTCFullYear(), 11, 31);
  return end.toISOString().slice(0, 10);
}

/**
 * Periods that an api returns with their first days only, each with its last day too, which periodName, the charts
 * and periodRows need.
 */
export function datedPeriods<P extends { start: string }>(
  periods: P[],
  granularity: Granularity,
): (P & { end: string })[] {
  return periods.map((period) => ({ ...period, end: periodEnd(period.start, granularity) }));
}

/** When something happened, in the browser's time zone, e.g. "Dec 8, 2026, 2:15:07 PM": a history's requests. */
export function formatWhen(when: string): string {
  return new Date(when).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });
}

/** A whole number in full, e.g. "12,345", for the tables. */
export function formatInteger(value: number): string {
  return new Intl.NumberFormat(currentLanguage()).format(value);
}

/** A share, e.g. 0.125 as "12.5%", with at most one decimal. */
export function formatPercent(share: number): string {
  const formatter = new Intl.NumberFormat(currentLanguage(), { style: "percent", maximumFractionDigits: 1 });
  return formatter.format(share);
}

/** How long something took, e.g. "840 ms", "1.24 s" or "2 min 5 s". */
export function formatDuration(ms: number): string {
  if (ms < 1000) return interpolate(gettext("%(count)s ms"), { count: Math.round(ms) });
  const seconds = ms / 1000;
  if (seconds < 60) {
    const formatter = new Intl.NumberFormat(currentLanguage(), { maximumFractionDigits: 2 });
    return interpolate(gettext("%(count)s s"), { count: formatter.format(seconds) });
  }
  const whole = Math.round(seconds);
  return interpolate(gettext("%(minutes)s min %(seconds)s s"), {
    minutes: formatInteger(Math.floor(whole / 60)),
    seconds: whole % 60,
  });
}

/** Whether a metric is a time in milliseconds, as its name says, e.g. "medianMs". */
function isDuration(metric: string): boolean {
  return metric.endsWith("Ms");
}

/** Whether a metric is a share, e.g. 0.125, as its name says, e.g. "errorRate". */
export function isShare(metric: string): boolean {
  return metric.endsWith("Rate");
}

/**
 * A metric's value, compact, for the chart's axis, e.g. "$1.25" for the cost, "1.24 s" for a time in milliseconds
 * (whose name ends in Ms), "12.5%" for a share (whose name ends in Rate), or "12.3K" for any other.
 */
export function formatMetric(metric: string, value: number): string {
  if (isDuration(metric)) return formatDuration(value);
  if (isShare(metric)) return formatPercent(value);
  if (metric === "cost") return formatCost(value);
  return formatCount(value);
}

/** A metric's value in full, as formatMetric's but "12,345" for a count, for the chart's tooltip. */
export function formatMetricInFull(metric: string, value: number): string {
  if (isDuration(metric)) return formatDuration(value);
  if (isShare(metric)) return formatPercent(value);
  if (metric === "cost") return formatCost(value);
  return formatInteger(value);
}

/** The name of a metric among its options, e.g. "Cost", or its value if it isn't one of them. */
export function metricName<M extends string>(metrics: MetricOption<M>[], metric: M): string {
  const option = metrics.find((candidate) => candidate.value === metric);
  if (option) return option.label;
  return metric;
}

/** A CSV field, quoted when it holds a comma, a quote or a line break. */
export function csvField(value: string | number): string {
  const text = String(value);
  if (!/[",\n\r]/.test(text)) return text;
  const escaped = text.replaceAll('"', '""');
  return `"${escaped}"`;
}
