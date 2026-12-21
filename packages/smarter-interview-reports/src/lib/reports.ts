/**
 * The tables of an Interview's report, as @smarter/common/reports draws them: each step's answers, a triage's
 * outcomes, a checklist's failed checks, an order's items and the LLMClients that ran it.
 */
import { gettext, interpolate } from "@smarter/common";
import { integerCell, nameCell, type ReportCell, type ReportTable } from "@smarter/common/reports";

import type { InterviewReport, InterviewStepRow } from "../contract.gen";

import { formatMoney } from "./labels";

/** An amount as a cell. */
function moneyCell(amount: number, currency: string): ReportCell {
  return { text: formatMoney(amount, currency), csv: amount };
}

/** The table of a step's answers: each option that was picked, most picked first, and the written answers. */
export function stepTable(step: InterviewStepRow): ReportTable {
  const rows: ReportCell[][] = [];
  for (const option of step.options) {
    rows.push([nameCell(option.text), integerCell(option.picks)]);
  }
  if (step.written > 0) {
    rows.push([nameCell(gettext("Written answers")), integerCell(step.written)]);
  }
  return {
    title: interpolate(gettext("%(prompt)s (%(answers)s answers)"), {
      prompt: step.prompt,
      answers: String(step.answers),
    }),
    csvName: `step-${step.step}`,
    columns: [
      { header: gettext("Answer"), csvHeader: "answer", wraps: true },
      { header: gettext("People"), csvHeader: "people", numeric: true, summable: false },
    ],
    rows,
    totals: null,
    empty: gettext("No answers yet."),
  };
}

/** The tables of the steps that have answers to count: every step but one that only shows content. */
export function stepTables(report: InterviewReport): ReportTable[] {
  const tables: ReportTable[] = [];
  for (const step of report.steps) {
    if (step.type === "content") continue;
    tables.push(stepTable(step));
  }
  return tables;
}

/** The tables of what the mode adds, and of the LLMClients: only those with rows. */
export function modeTables(report: InterviewReport): ReportTable[] {
  const tables: ReportTable[] = [];
  if (report.order && report.order.items.length > 0) {
    const currency = report.order.currency;
    tables.push({
      title: gettext("Items ordered"),
      csvName: "items",
      columns: [
        { header: gettext("Item"), csvHeader: "item" },
        { header: gettext("Quantity"), csvHeader: "quantity", numeric: true },
        { header: gettext("Total"), csvHeader: "total", numeric: true, summable: false },
      ],
      rows: report.order.items.map((item) => [
        nameCell(item.item),
        integerCell(item.quantity),
        moneyCell(item.total, currency),
      ]),
      totals: null,
      empty: gettext("No orders yet."),
    });
  }
  if (report.routes.length > 0) {
    tables.push({
      title: gettext("Outcomes"),
      csvName: "outcomes",
      columns: [
        { header: gettext("Outcome"), csvHeader: "outcome" },
        { header: gettext("Route"), csvHeader: "route" },
        { header: gettext("Runs"), csvHeader: "runs", numeric: true },
      ],
      rows: report.routes.map((row) => [nameCell(row.outcome), nameCell(row.route), integerCell(row.runs)]),
      totals: null,
      empty: gettext("No outcomes yet."),
    });
  }
  if (report.failures.length > 0) {
    tables.push({
      title: gettext("Failed checks"),
      csvName: "failed-checks",
      columns: [
        { header: gettext("Check"), csvHeader: "check", wraps: true },
        { header: gettext("Failures"), csvHeader: "failures", numeric: true },
      ],
      rows: report.failures.map((row) => [nameCell(row.check), integerCell(row.failures)]),
      totals: null,
      empty: gettext("No failed checks."),
    });
  }
  if (report.llmclients.length > 0) {
    tables.push({
      title: gettext("LLMClients"),
      csvName: "llmclients",
      columns: [
        { header: gettext("LLMClient"), csvHeader: "llmclient" },
        { header: gettext("Runs"), csvHeader: "runs", numeric: true },
      ],
      rows: report.llmclients.map((row) => [nameCell(row.name), integerCell(row.runs)]),
      totals: null,
      empty: gettext("No runs yet."),
    });
  }
  return tables;
}
