/**
 * The tables of the guardrail reports, built from the api's answers with @smarter/common/reports' cells, so that they
 * foot, print and download as every other report's do.
 *
 * - The summary is one row per guardrail (summaryTable).
 * - A guardrail's detail has its events by day or week (periodsTable), and by outcome, stage, severity and source
 *   (breakdownTables). Each adds up to the detail's totals.
 *
 * They count findings, not prompts. The events themselves are no ReportTable: they excerpt prompts, which no CSV file
 * may have.
 */
import { gettext } from "@smarter/common";
import {
  breakdownTable,
  formatWhen,
  integerCell,
  nameCell,
  periodRows,
  totalsRow,
  type MetricOption,
  type NamedUsage,
  type ReportCell,
  type ReportColumn,
  type ReportTable,
  type UsageColumns,
} from "@smarter/common/reports";

import type {
  GuardrailDetailPeriod,
  GuardrailDetailReport,
  GuardrailEventCounts,
  GuardrailSourceRow,
  GuardrailSummaryReport,
  GuardrailSummaryRow,
} from "../contract.gen";

import { guardrailChoice } from "./choices";
import { categoryNames, dispositionNames, sourceName, stageNames, statusName } from "./labels";

/** A source that the events are filtered by. */
export interface EventSource {
  kind: "llmclient" | "proxy";
  id: number;
  name: string;
}

/** The counts' columns of every table. */
export function countColumns(): ReportColumn[] {
  return [
    { header: gettext("Findings"), csvHeader: "findings", numeric: true },
    { header: gettext("Blocked"), csvHeader: "blocked", numeric: true },
    { header: gettext("Redacted"), csvHeader: "redacted", numeric: true },
    { header: gettext("Monitored"), csvHeader: "monitored", numeric: true },
    { header: gettext("Errors"), csvHeader: "errors", numeric: true },
  ];
}

/** The cells of some counts, in the counts' columns. */
export function countCells(counts: GuardrailEventCounts): ReportCell[] {
  return [
    integerCell(counts.findings),
    integerCell(counts.blocked),
    integerCell(counts.redacted),
    integerCell(counts.monitored),
    integerCell(counts.errors),
  ];
}

/** The metrics that a guardrail's chart offers. */
export type ChartMetric = "findings" | "blocked" | "redacted" | "monitored" | "errors";

/** The metrics of a guardrail's chart, the first shown at first. */
export function chartMetrics(): MetricOption<ChartMetric>[] {
  return [
    { value: "findings", label: gettext("Findings") },
    { value: "blocked", label: gettext("Blocked") },
    { value: "redacted", label: gettext("Redacted") },
    { value: "monitored", label: gettext("Monitored") },
    { value: "errors", label: gettext("Errors") },
  ];
}

/** When a guardrail last triggered, as a cell: "Never" if it hasn't. */
export function lastTriggeredCell(lastEventAt: string | null): ReportCell {
  if (!lastEventAt) return { text: gettext("Never"), csv: "" };
  return { text: formatWhen(lastEventAt), csv: lastEventAt };
}

/** A guardrail's category, as a cell: blank for a deleted guardrail. */
function categoryCell(row: GuardrailSummaryRow): ReportCell {
  if (row.category === null) return { text: "—", csv: "" };
  return { text: categoryNames()[row.category], csv: row.category };
}

/**
 * The summary: one row per guardrail, by name, those that never triggered too, and the deleted ones last. With
 * onSelect, each name opens the guardrail's detail, or a deleted one's events: see lib/choices.
 */
export function summaryTable(report: GuardrailSummaryReport, onSelect?: (choice: string) => void): ReportTable {
  const blank: ReportCell = { text: "", csv: "" };
  return {
    title: gettext("Guardrails"),
    csvName: "summary",
    columns: [
      { header: gettext("Guardrail"), csvHeader: "guardrail" },
      { header: gettext("Category"), csvHeader: "category" },
      { header: gettext("Status"), csvHeader: "status" },
      ...countColumns(),
      { header: gettext("Awaiting review"), csvHeader: "awaiting_review", numeric: true },
      { header: gettext("Last triggered"), csvHeader: "last_triggered" },
    ],
    rows: report.guardrails.map((row) => [
      { ...nameCell(row.name), onSelect: onSelect ? () => onSelect(guardrailChoice(row)) : undefined },
      categoryCell(row),
      nameCell(statusName(row)),
      ...countCells(row),
      integerCell(row.awaitingReview),
      lastTriggeredCell(row.lastEventAt ?? null),
    ]),
    totals: totalsRow([blank, blank, ...countCells(report.totals), integerCell(report.awaitingReview), blank]),
    empty: gettext("No guardrails to show."),
  };
}

/** A period of a detail, with its last day, which the shared charts and tables need. */
export type DatedPeriod = GuardrailDetailPeriod & { end: string };

/** The last day of a period that starts on a day, YYYY-MM-DD: the day itself, or a week's Sunday. */
function periodEnd(start: string, granularity: GuardrailDetailReport["granularity"]): string {
  if (granularity === "day") return start;
  const end = new Date(`${start}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  return end.toISOString().slice(0, 10);
}

/** A detail's periods, oldest first, each with its last day. */
export function datedPeriods(report: GuardrailDetailReport): DatedPeriod[] {
  return report.periods.map((period) => ({ ...period, end: periodEnd(period.start, report.granularity) }));
}

/** A guardrail's events by day or week, with the range's totals. */
export function periodsTable(report: GuardrailDetailReport): ReportTable {
  const isWeekly = report.granularity === "week";
  return {
    title: isWeekly ? gettext("Findings by week") : gettext("Findings by day"),
    csvName: `findings-by-${report.granularity}`,
    columns: [
      { header: isWeekly ? gettext("Week") : gettext("Day"), csvHeader: report.granularity },
      ...countColumns(),
    ],
    rows: periodRows(datedPeriods(report), report.granularity, countCells),
    totals: totalsRow(countCells(report.totals)),
    empty: gettext("No days in this range."),
  };
}

/** The source of a row or an event, to filter the events by, or null for a deleted one. */
export function eventSource(source: Pick<GuardrailSourceRow, "kind" | "sourceId" | "name">): EventSource | null {
  if (source.kind === null || source.sourceId === null) return null;
  return { kind: source.kind, id: source.sourceId, name: source.name };
}

/**
 * A guardrail's events by outcome, stage, severity and source. With onSelectSource, each source's name filters the
 * events by it.
 */
export function breakdownTables(
  report: GuardrailDetailReport,
  onSelectSource?: (source: EventSource) => void,
): ReportTable[] {
  const counts: UsageColumns<GuardrailEventCounts> = { columns: countColumns(), cells: countCells };
  // an outcome's other counts only repeat its name, e.g. the blocked events that were blocked.
  const events: UsageColumns<GuardrailEventCounts> = {
    columns: [{ header: gettext("Events"), csvHeader: "events", numeric: true }],
    cells: (usage) => [integerCell(usage.events)],
  };
  const empty = gettext("Nothing was found in this range.");
  const table = (
    title: string,
    csvName: string,
    header: string,
    rows: NamedUsage<GuardrailEventCounts>[],
    columns = counts,
  ) => breakdownTable(title, csvName, header, rows, report.totals, columns, empty);

  const outcomes = report.outcomes.map((row) => ({ name: dispositionNames()[row.disposition], usage: row }));
  const sources = report.sources.map((row) => ({ name: sourceName(row.kind, row.name), usage: row }));
  const stages = report.stages.map((row) => ({ name: stageNames()[row.stage], usage: row }));
  const severities = report.severities.map((row) => ({ name: String(row.severity), usage: row }));

  const sourcesTable = table(gettext("By source"), "by-source", gettext("Source"), sources);
  report.sources.forEach((row, index) => {
    const source = eventSource(row);
    if (source && onSelectSource) sourcesTable.rows[index][0].onSelect = () => onSelectSource(source);
  });
  return [
    table(gettext("By outcome"), "by-outcome", gettext("Outcome"), outcomes, events),
    sourcesTable,
    table(gettext("By stage"), "by-stage", gettext("Screened"), stages),
    table(gettext("By severity"), "by-severity", gettext("Severity"), severities),
  ];
}
