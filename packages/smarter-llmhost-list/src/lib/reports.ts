/**
 * The tables of the LLMHosts report, built from the api's answer with @smarter/common/reports' cells, so that they
 * foot, print and download as every other report's do.
 *
 * - The LLMHosts as they are now (hostsTable), and what each did over the range (activityTable).
 * - The computes, and what their nodes cost over the range (computesTable), which is what Smarter charges. An LLMHost's
 *   own cost is an estimate, so it isn't added up with it.
 * - The computes' cost by day, week or month (costPeriodsTable), and the range's latest events (eventsTable).
 */
import { currentLanguage, gettext, interpolate } from "@smarter/common";
import {
  blankCell,
  costCell,
  integerCell,
  nameCell,
  periodRows,
  totalsRow,
  whenCell,
  type MetricOption,
  type ReportCell,
  type ReportTable,
} from "@smarter/common/reports";

import type { LLMHostReportRow, LLMHostsReport } from "../contract.gen";

import { hostEventNames, hostStatusNames } from "./status";

/** The metric of the report's chart. */
export const COST_METRICS: MetricOption<"cost">[] = [{ value: "cost", label: gettext("Compute cost") }];

/** A number of hours, e.g. "1,204.5", as a cell, or a dash for none. */
function hoursCell(hours: number | null): ReportCell {
  if (hours === null) return { text: "—", csv: "" };
  const formatter = new Intl.NumberFormat(currentLanguage(), { maximumFractionDigits: 1 });
  return { text: formatter.format(hours), csv: hours };
}

/** A cost, in USD, as a cell that isn't added up, or a dash for none. */
function optionalCostCell(cost: number | null): ReportCell {
  if (cost === null) return { text: "—", csv: "" };
  return costCell(cost);
}

/** A name, or a dash for none. */
function optionalNameCell(name: string | null): ReportCell {
  if (!name) return { text: "—", csv: "" };
  return nameCell(name);
}

/** A model's name, or a dash for none. A url, e.g. of a model's file, shows its last part, and is whole in the CSV. */
function modelCell(model: string | null): ReportCell {
  if (!model || !/^[a-z][a-z0-9+.-]*:\/\//i.test(model)) return optionalNameCell(model);
  const parts = model.split("/").filter(Boolean);
  return { text: parts[parts.length - 1], csv: model };
}

/** Its replicas that are ready, of those that it has, e.g. "1 of 2". */
function replicasCell(row: LLMHostReportRow): ReportCell {
  const text = interpolate(gettext("%(ready)s of %(count)s"), { ready: row.readyReplicas, count: row.replicas });
  return { text, csv: row.readyReplicas };
}

/** The LLMHosts as they are now: those in error first, then the others that are deployed. */
export function hostsTable(report: LLMHostsReport): ReportTable {
  const statusNames = hostStatusNames();
  const { totals } = report;
  return {
    title: gettext("LLMHosts now"),
    csvName: "llmhosts",
    columns: [
      { header: gettext("LLMHost"), csvHeader: "llmhost" },
      { header: gettext("Status"), csvHeader: "status" },
      { header: gettext("Replicas ready"), csvHeader: "ready_replicas", numeric: true, summable: false },
      { header: gettext("GPUs"), csvHeader: "gpus", numeric: true },
      { header: gettext("Uptime, hours"), csvHeader: "uptime_hours", numeric: true, summable: false },
      { header: gettext("Cost per hour"), csvHeader: "cost_per_hour", numeric: true, summable: false },
      { header: gettext("Estimated cost since launch"), csvHeader: "estimated_cost", numeric: true, summable: false },
      { header: gettext("Model"), csvHeader: "model" },
      { header: gettext("Engine"), csvHeader: "engine" },
      { header: gettext("Compute"), csvHeader: "compute" },
      { header: gettext("GPU type"), csvHeader: "gpu_type" },
      { header: gettext("Owner"), csvHeader: "username" },
      { header: gettext("Account"), csvHeader: "account" },
    ],
    rows: report.llmhosts.map((row) => [
      nameCell(row.name),
      { text: statusNames[row.status], csv: row.status },
      replicasCell(row),
      integerCell(row.gpus),
      hoursCell(row.uptimeHours),
      optionalCostCell(row.costPerHour),
      optionalCostCell(row.estimatedCost),
      modelCell(row.model),
      nameCell(row.engine),
      optionalNameCell(row.compute),
      optionalNameCell(row.gpuType),
      nameCell(row.username),
      nameCell(row.companyName),
    ]),
    totals: totalsRow([blankCell(), blankCell(), integerCell(totals.gpus), ...Array.from({ length: 9 }, blankCell)]),
    empty: gettext("No LLMHosts."),
  };
}

/** What each LLMHost did over the range. */
export function activityTable(report: LLMHostsReport): ReportTable {
  const { totals } = report;
  return {
    title: gettext("Activity in the range"),
    csvName: "activity",
    columns: [
      { header: gettext("LLMHost"), csvHeader: "llmhost" },
      { header: gettext("Launches"), csvHeader: "launches", numeric: true },
      { header: gettext("Errors"), csvHeader: "errors", numeric: true },
      { header: gettext("Hours deployed"), csvHeader: "hours_deployed", numeric: true, summable: false },
      { header: gettext("Hours serving"), csvHeader: "hours_serving", numeric: true, summable: false },
    ],
    rows: report.llmhosts.map((row) => [
      nameCell(row.name),
      integerCell(row.launches),
      integerCell(row.errors),
      hoursCell(row.hoursDeployed),
      hoursCell(row.hoursServing),
    ]),
    totals: totalsRow([integerCell(totals.launches), integerCell(totals.errors), blankCell(), blankCell()]),
    empty: gettext("No LLMHosts."),
  };
}

/** The computes, the costliest first, and what their nodes cost over the range. */
export function computesTable(report: LLMHostsReport): ReportTable {
  return {
    title: gettext("Computes"),
    csvName: "computes",
    columns: [
      { header: gettext("Compute"), csvHeader: "compute" },
      { header: gettext("Instance type"), csvHeader: "instance_type" },
      { header: gettext("Nodes ready"), csvHeader: "ready_nodes", numeric: true, summable: false },
      { header: gettext("Price per hour"), csvHeader: "price_per_hour", numeric: true, summable: false },
      { header: gettext("LLMHosts"), csvHeader: "llmhosts", numeric: true },
      { header: gettext("Hours charged"), csvHeader: "hours_charged", numeric: true, summable: false },
      { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
      { header: gettext("Owner"), csvHeader: "username" },
    ],
    rows: report.computes.map((row) => [
      nameCell(row.name),
      nameCell(row.instanceType),
      {
        text: interpolate(gettext("%(ready)s of at most %(count)s"), { ready: row.readyNodes, count: row.maxNodes }),
        csv: row.readyNodes,
      },
      optionalCostCell(row.pricePerHour),
      integerCell(row.llmhosts),
      hoursCell(row.hoursCharged),
      costCell(row.cost),
      nameCell(row.username),
    ]),
    totals: totalsRow([...Array.from({ length: 5 }, blankCell), costCell(report.totals.computeCost), blankCell()]),
    empty: gettext("No LLMHostComputes."),
  };
}

/** What the computes' nodes cost, by day, week or month. */
export function costPeriodsTable(report: LLMHostsReport): ReportTable {
  return {
    title: gettext("Compute cost by period"),
    csvName: `compute-cost-by-${report.granularity}`,
    columns: [
      { header: gettext("Period"), csvHeader: "period_start" },
      { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
    ],
    rows: periodRows(report.periods, report.granularity, (period) => [costCell(period.cost)]),
    totals: totalsRow([costCell(report.totals.computeCost)]),
    empty: gettext("No days in this range."),
  };
}

/** The range's latest events, newest first. */
export function eventsTable(report: LLMHostsReport): ReportTable {
  const statusNames = hostStatusNames();
  const eventNames = hostEventNames();
  const shown = report.events.length;
  return {
    title: gettext("Events"),
    csvName: "events",
    columns: [
      { header: gettext("When"), csvHeader: "created_at" },
      { header: gettext("LLMHost"), csvHeader: "llmhost" },
      { header: gettext("Event"), csvHeader: "event" },
      { header: gettext("Status after it"), csvHeader: "status" },
      { header: gettext("Message"), csvHeader: "message" },
    ],
    rows: report.events.map((event) => [
      whenCell(event.createdAt),
      event.llmhostId === null
        ? { text: interpolate(gettext("%(name)s (deleted)"), { name: event.name }), csv: event.name }
        : nameCell(event.name),
      { text: eventNames[event.eventType], csv: event.eventType },
      { text: statusNames[event.status], csv: event.status },
      nameCell(event.message),
    ]),
    totals: totalsRow([
      {
        text: interpolate(gettext("%(shown)s of %(count)s"), { shown, count: report.eventCount }),
        csv: report.eventCount,
      },
      ...Array.from({ length: 3 }, blankCell),
    ]),
    empty: gettext("No events in this range."),
  };
}
