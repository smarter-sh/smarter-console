/**
 * The tables, chart metrics and names of the Latency report, built from the api's answer with @smarter/common/reports'
 * cells, so that they foot, print and download as every other report's do.
 *
 * Each breakdown's requests, errors and untimed requests add up to the report's. Its percentiles don't: the totals row
 * has those of all of the requests. A request that names no resource, or that called no model, has a row too.
 */
import { gettext, interpolate, ngettext } from "@smarter/common";
import {
  blankCell,
  datedPeriods,
  durationCell,
  integerCell,
  modelName,
  nameCell,
  periodRows,
  totalsRow,
  whenCell,
  type Granularity,
  type MetricOption,
  type ReportCell,
  type ReportColumn,
  type ReportTable,
} from "@smarter/common/reports";

import type { Choice } from "../components/ChoiceMenu";
import type { LatencyReport, LatencyTimes, SlowRequest } from "../contract.gen";

/** The requests that the report covers. */
export type LatencyKind = LatencyReport["kind"];

/** The requests that the report may cover, in the menu's order. */
export function latencyKinds(): Choice<LatencyKind>[] {
  return [
    { value: "prompts", label: gettext("Prompts") },
    { value: "commands", label: gettext("Commands") },
  ];
}

/** The metrics of the report's chart. */
export type LatencyMetric = "medianMs" | "p95Ms" | "p99Ms" | "requests" | "errors";

/** The metrics of the report's chart, the first shown at first. */
export function latencyMetrics(): MetricOption<LatencyMetric>[] {
  return [
    { value: "medianMs", label: gettext("Median") },
    { value: "p95Ms", label: gettext("95th percentile") },
    { value: "p99Ms", label: gettext("99th percentile") },
    { value: "requests", label: gettext("Requests") },
    { value: "errors", label: gettext("Errors") },
  ];
}

/** A resource's kind, as its record locator names it, e.g. llmclient, for the reader. Any other is named as it is. */
export function resourceKindLabel(kind: string): string {
  const names: Record<string, string> = {
    customdomain: gettext("Custom Domain"),
    guardrail: gettext("Guardrail"),
    llmclient: gettext("LLMClient"),
    mcpclient: gettext("MCP Client"),
    pluginmeta: gettext("LLM tool"),
    provider: gettext("Provider"),
    proxy: gettext("Proxy"),
    secret: gettext("Secret"),
    smarterauthtoken: gettext("API key"),
    vectorsearch: gettext("Vectorsearch"),
    vectorstoremeta: gettext("Vectorstore"),
  };
  return names[kind] ?? kind;
}

/** A resource's name, or what stands in for a deleted one's, or for the requests that name none. */
export function latencyResourceName(kind: string, name: string): string {
  if (name) return name;
  if (kind) return gettext("(deleted)");
  return gettext("(no resource)");
}

/** The columns of a set of requests' times. */
function timeColumns(): ReportColumn[] {
  return [
    { header: gettext("Requests"), csvHeader: "requests", numeric: true },
    { header: gettext("Errors"), csvHeader: "errors", numeric: true },
    { header: gettext("Untimed"), csvHeader: "untimed", numeric: true },
    { header: gettext("Median"), csvHeader: "median_ms", numeric: true, summable: false },
    { header: gettext("95th percentile"), csvHeader: "p95_ms", numeric: true, summable: false },
    { header: gettext("99th percentile"), csvHeader: "p99_ms", numeric: true, summable: false },
  ];
}

/** A set of requests' cells, in the times' columns. */
function timeCells(times: LatencyTimes): ReportCell[] {
  return [
    integerCell(times.requests),
    integerCell(times.errors),
    integerCell(times.untimed),
    durationCell(times.medianMs),
    durationCell(times.p95Ms),
    durationCell(times.p99Ms),
  ];
}

/** The times by day, week, month or year, with the range's totals. */
export function latencyPeriodsTable(report: LatencyReport): ReportTable {
  const { granularity } = report;
  const titles: Record<Granularity, string> = {
    day: gettext("Latency by day"),
    week: gettext("Latency by week"),
    month: gettext("Latency by month"),
    year: gettext("Latency by year"),
  };
  return {
    title: titles[granularity],
    csvName: `latency-by-${granularity}`,
    columns: [{ header: gettext("Period"), csvHeader: "period_start" }, ...timeColumns()],
    rows: periodRows(datedPeriods(report.periods, granularity), granularity, timeCells),
    totals: totalsRow(timeCells(report.totals)),
    empty: gettext("No days in this range."),
  };
}

/** What a breakdown says when the range has no requests. */
function noRequests(): string {
  return gettext("No requests in this range.");
}

/** The times of each resource, the slowest first. */
export function latencyResourcesTable(report: LatencyReport): ReportTable {
  return {
    title: gettext("Latency by resource"),
    csvName: "latency-by-resource",
    columns: [
      { header: gettext("Resource"), csvHeader: "resource" },
      { header: gettext("Kind"), csvHeader: "kind" },
      ...timeColumns(),
    ],
    rows: report.resources.map((row) => [
      nameCell(latencyResourceName(row.kind, row.name)),
      { text: resourceKindLabel(row.kind), csv: row.kind },
      ...timeCells(row),
    ]),
    totals: totalsRow([blankCell(), ...timeCells(report.totals)]),
    empty: noRequests(),
  };
}

/** The times of each model, the slowest first. */
export function latencyModelsTable(report: LatencyReport): ReportTable {
  return {
    title: gettext("Latency by model"),
    csvName: "latency-by-model",
    columns: [
      { header: gettext("Model"), csvHeader: "model" },
      { header: gettext("Provider"), csvHeader: "provider" },
      ...timeColumns(),
    ],
    rows: report.models.map((row) => [nameCell(modelName(row.model)), nameCell(row.provider), ...timeCells(row)]),
    totals: totalsRow([blankCell(), ...timeCells(report.totals)]),
    empty: noRequests(),
  };
}

/** A command's name, or what stands in for a request's that the journal has no command for, e.g. a malformed one. */
export function commandName(command: string): string {
  return command || gettext("(no command)");
}

/** The times of each command, the slowest first. */
export function latencyCommandsTable(report: LatencyReport): ReportTable {
  return {
    title: gettext("Latency by command"),
    csvName: "latency-by-command",
    columns: [
      { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("Kind"), csvHeader: "kind" },
      ...timeColumns(),
    ],
    rows: report.commands.map((row) => [nameCell(commandName(row.command)), nameCell(row.thing), ...timeCells(row)]),
    totals: totalsRow([blankCell(), ...timeCells(report.totals)]),
    empty: noRequests(),
  };
}

/** The cells of one of the slowest requests that depend on the report's kind: its model, or its command. */
function slowRequestCell(kind: LatencyKind, request: SlowRequest): ReportCell {
  if (kind === "prompts") return nameCell(modelName(request.model));
  return nameCell(commandName(request.command));
}

/** The slowest requests, failed ones included. Their times aren't added up: the totals row counts them. */
export function slowestTable(report: LatencyReport): ReportTable {
  const isPrompts = report.kind === "prompts";
  const count = report.slowest.length;
  const countText = interpolate(ngettext("%(count)s request", "%(count)s requests", count), { count });
  return {
    title: isPrompts ? gettext("Slowest prompts") : gettext("Slowest commands"),
    csvName: "slowest",
    columns: [
      { header: gettext("When"), csvHeader: "created_at" },
      { header: gettext("Time taken"), csvHeader: "duration_ms", numeric: true, summable: false },
      { header: gettext("Resource"), csvHeader: "resource" },
      { header: gettext("Kind"), csvHeader: "kind" },
      isPrompts
        ? { header: gettext("Model"), csvHeader: "model" }
        : { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("User"), csvHeader: "username" },
      { header: gettext("Status"), csvHeader: "status_code" },
      { header: gettext("Journal key"), csvHeader: "journal_key" },
    ],
    rows: report.slowest.map((request) => [
      whenCell(request.createdAt),
      durationCell(request.durationMs),
      nameCell(latencyResourceName(request.resourceKind, request.resourceName)),
      nameCell(request.thing),
      slowRequestCell(report.kind, request),
      nameCell(request.username || gettext("(not signed in)")),
      { text: String(request.statusCode), csv: request.statusCode },
      // enough to find the entry in the journal; the CSV has the whole key.
      { text: `${request.key.slice(0, 8)}…`, csv: request.key },
    ]),
    totals: totalsRow([blankCell(), { text: countText, csv: count }, ...Array.from({ length: 5 }, blankCell)]),
    empty: gettext("No timed requests in this range."),
  };
}
