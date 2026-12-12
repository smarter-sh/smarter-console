/**
 * The charts of a usage report: a bar per period, or per day, of one metric, and a trend whose metric the user
 * chooses. They use the theme's colors, which follow the console's light and dark modes.
 */
import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { gettext, interpolate } from "../lib/i18n";

import {
  formatMetric,
  formatMetricInFull,
  isShare,
  metricName,
  periodLabel,
  periodName,
  type Granularity,
  type MetricOption,
} from "./format";
import { NO_PRINT_CLASS } from "./print";
import "./styles.css";

/** The chart's height, in pixels, which the skeleton of a report that is loading takes too. */
export const CHART_HEIGHT = 260;

/** The color of the trend's bars: the theme's primary color, which follows the console's light and dark modes. */
const BAR_COLOR = "var(--bs-primary)";

/** A bar of the chart: its axis label, its full name for the tooltip, and its value, or null for no bar. */
export interface ChartRow {
  label: string;
  name: string;
  value: number | null;
}

/** The chart's title, e.g. "Cost per day", of a metric's name. */
export function chartTitle(metricLabel: string, granularity: Granularity): string {
  const titles: Record<Granularity, string> = {
    day: gettext("%(metric)s per day"),
    week: gettext("%(metric)s per week"),
    month: gettext("%(metric)s per month"),
    year: gettext("%(metric)s per year"),
  };
  return interpolate(titles[granularity], { metric: metricLabel });
}

/** The bars of one metric of a report's periods. */
export function periodChartRows<P extends { start: string; end: string }>(
  periods: P[],
  granularity: Granularity,
  value: (period: P) => number | null,
): ChartRow[] {
  const rows: ChartRow[] = [];
  for (const period of periods) {
    rows.push({
      label: periodLabel(period.start, granularity),
      name: periodName(period, granularity),
      value: value(period),
    });
  }
  return rows;
}

/** The tooltip's title: the full name of the hovered bar's row, e.g. "Dec 8, 2026". */
export function tooltipLabel(payload: readonly { payload?: unknown }[] | undefined): string {
  const row = payload?.[0]?.payload as { name?: string } | undefined;
  return row?.name ?? "";
}

/** The tooltip's line: the hovered bar's value in full, and the metric's name. */
export function tooltipValue(metric: string, metricLabel: string, value: unknown): [string, string] {
  const text = typeof value === "number" ? formatMetricInFull(metric, value) : String(value ?? "");
  return [text, metricLabel];
}

export interface TrendChartProps {
  title: string;
  rows: ChartRow[];
  /** The metric whose values the bars are, which formats them: see formatMetric. */
  metric: string;
  /** The metric's name, for the tooltip. */
  metricLabel: string;
}

/** A trend: a bar per row, of one metric. */
export function TrendChart({ title, rows, metric, metricLabel }: TrendChartProps) {
  return (
    <figure className="smarter-report-chart" aria-label={title}>
      <figcaption className="smarter-report-caption">{title}</figcaption>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--bs-gray-200)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "var(--bs-gray-300)" }}
            tick={{ fill: "var(--bs-gray-600)", fontSize: 12 }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--bs-gray-600)", fontSize: 12 }}
            tickFormatter={(value: number) => formatMetric(metric, value)}
            allowDecimals={metric === "cost" || isShare(metric)}
            width={64}
          />
          <Tooltip
            cursor={{ fill: "var(--bs-gray-100)" }}
            labelFormatter={(_label, payload) => tooltipLabel(payload)}
            formatter={(value) => tooltipValue(metric, metricLabel, value)}
          />
          <Bar dataKey="value" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}

/** A metric's trend over a report's periods. */
export function PeriodChart<M extends string, P extends { start: string; end: string } & Record<M, number | null>>({
  periods,
  granularity,
  metric,
  metrics,
}: {
  periods: P[];
  granularity: Granularity;
  metric: M;
  metrics: MetricOption<M>[];
}) {
  const label = metricName(metrics, metric);
  const rows = periodChartRows(periods, granularity, (period) => period[metric]);
  return <TrendChart title={chartTitle(label, granularity)} rows={rows} metric={metric} metricLabel={label} />;
}

/** A trend over a report's periods, with a control that chooses its metric, which isn't printed. */
export function PeriodTrend<M extends string, P extends { start: string; end: string } & Record<M, number | null>>({
  periods,
  granularity,
  metrics,
}: {
  periods: P[];
  granularity: Granularity;
  /** The metrics that the control offers, the first of them at first. */
  metrics: MetricOption<M>[];
}) {
  const metricId = useId();
  const [metric, setMetric] = useState<M>(metrics[0].value);
  return (
    <section className="smarter-report-section">
      <div className={`smarter-report-control smarter-report-control-inline ${NO_PRINT_CLASS}`}>
        <label htmlFor={metricId}>{gettext("Chart")}</label>
        <select
          id={metricId}
          className="form-select form-select-sm w-auto"
          value={metric}
          onChange={(event) => setMetric(event.target.value as M)}
        >
          {metrics.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <PeriodChart periods={periods} granularity={granularity} metric={metric} metrics={metrics} />
    </section>
  );
}
