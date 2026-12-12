/**
 * The tables, chart and names of the Budgets reports, built from the api's answer with @smarter/common/reports' cells,
 * so that they print and download as every other report's do.
 *
 * - Every attached budget has a row (budgetsTable), with its resource's spending against its limits now, and how many of
 *   its last billing periods reached the limit. The rows aren't added up: some budgets are in USD, some in tokens, and
 *   several may count the same spending.
 * - One attached budget has its last billing periods (budgetPeriodsTable, budgetChartRows).
 */
import { currentLanguage, formatCost, gettext, interpolate, ngettext } from "@smarter/common";
import {
  blankCell,
  costCell,
  datedPeriods,
  dayCell,
  formatInteger,
  integerCell,
  nameCell,
  percentCell,
  periodLabel,
  periodName,
  totalsRow,
  type ChartRow,
  type ReportCell,
  type ReportTable,
} from "@smarter/common/reports";

import type { BudgetHistoryPeriod, BudgetHistoryReport, BudgetHistoryRow } from "../contract.gen";

/** What a budget's status may be: the first of these that applies to it. */
export type BudgetStatus = "locked" | "over" | "expired" | "inactive" | "ok";

/** An attached budget's status now. */
export function budgetStatus(row: BudgetHistoryRow): BudgetStatus {
  if (row.isLocked) return "locked";
  if (row.isOver) return "over";
  if (row.isExpired) return "expired";
  if (!row.isActive) return "inactive";
  return "ok";
}

/** The statuses, named. */
export function budgetStatusNames(): Record<BudgetStatus, string> {
  return {
    locked: gettext("Locked"),
    over: gettext("Over the limit"),
    expired: gettext("Expired"),
    inactive: gettext("Off"),
    ok: gettext("OK"),
  };
}

/** The kinds of resources that budgets are attached to, as the console names them. Any other is named as it is. */
export function resourceKindName(kind: string): string {
  const names: Record<string, string> = {
    Account: gettext("Account"),
    PluginMeta: gettext("LLM tool"),
    SmarterAuthToken: gettext("API key"),
    UserProfile: gettext("User"),
  };
  return names[kind] ?? kind;
}

/** The name of a row's resource, or what stands in for a deleted one's. */
export function budgetResourceName(row: Pick<BudgetHistoryRow, "resourceName">): string {
  return row.resourceName || gettext("(deleted)");
}

/** An amount in a budget's unit, e.g. "$12.50" or "40,000 tokens". */
export function formatAmount(unit: BudgetHistoryRow["unit"], amount: number): string {
  if (unit === "cost") return formatCost(amount);
  return interpolate(gettext("%(count)s tokens"), { count: formatInteger(Math.round(amount)) });
}

/** An amount as a cell, or a dash for none. */
function amountCell(unit: BudgetHistoryRow["unit"], amount: number | null): ReportCell {
  if (amount === null) return { text: "—", csv: "" };
  return { text: formatAmount(unit, amount), csv: amount };
}

/** A percentage of a limit, from 0, as a cell. */
function limitShareCell(percent: number | null): ReportCell {
  return percentCell(percent === null ? null : percent / 100);
}

/** A budget's billing period, e.g. "Monthly". */
export function budgetPeriodName(period: BudgetHistoryRow["period"]): string {
  const names: Record<BudgetHistoryRow["period"], string> = {
    hour: gettext("Hourly"),
    day: gettext("Daily"),
    week: gettext("Weekly"),
    month: gettext("Monthly"),
  };
  return names[period];
}

/** What a budget does when its limit is reached. */
export function budgetActionName(action: BudgetHistoryRow["action"]): string {
  if (action === "block") return gettext("Block");
  return gettext("Warn");
}

/** The attached budgets, those over a limit now first. With onSelect, each name opens the budget's history. */
export function budgetsTable(report: BudgetHistoryReport, onSelect?: (constraintId: number) => void): ReportTable {
  const statusNames = budgetStatusNames();
  const count = report.budgets.length;
  const countText = interpolate(ngettext("%(count)s resource", "%(count)s resources", count), { count });
  return {
    title: gettext("Budgets"),
    csvName: "budgets",
    columns: [
      { header: gettext("Budget"), csvHeader: "budget" },
      { header: gettext("Resource"), csvHeader: "resource" },
      { header: gettext("Kind"), csvHeader: "kind" },
      { header: gettext("Status"), csvHeader: "status" },
      { header: gettext("Period"), csvHeader: "period" },
      { header: gettext("Limit"), csvHeader: "periodic_limit", numeric: true, summable: false },
      { header: gettext("Spent in this period"), csvHeader: "periodic_actual", numeric: true, summable: false },
      { header: gettext("Share of limit"), csvHeader: "periodic_share", numeric: true, summable: false },
      { header: gettext("Total limit"), csvHeader: "absolute_limit", numeric: true, summable: false },
      { header: gettext("Share of total limit"), csvHeader: "absolute_share", numeric: true, summable: false },
      { header: gettext("Periods over"), csvHeader: "periods_over", numeric: true, summable: false },
      { header: gettext("Limit last reached"), csvHeader: "exceeded_at" },
    ],
    rows: report.budgets.map((row) => [
      { ...nameCell(row.budgetName), onSelect: onSelect ? () => onSelect(row.constraintId) : undefined },
      nameCell(budgetResourceName(row)),
      { text: resourceKindName(row.resourceKind), csv: row.resourceKind },
      { text: statusNames[budgetStatus(row)], csv: budgetStatus(row) },
      { text: budgetPeriodName(row.period), csv: row.period },
      amountCell(row.unit, row.periodicLimit),
      amountCell(row.unit, row.periodicActual),
      limitShareCell(row.periodicPercent),
      amountCell(row.unit, row.absoluteLimit),
      limitShareCell(row.absolutePercent),
      {
        text: interpolate(gettext("%(over)s of %(count)s"), { over: row.periodsOver, count: row.periods.length }),
        csv: row.periodsOver,
      },
      dayCell(row.exceededAt, gettext("Never")),
    ]),
    totals: totalsRow([{ text: countText, csv: count }, ...Array.from({ length: 10 }, blankCell)]),
    empty: gettext("No resource that you may see has a budget."),
  };
}

/** The hour that something began, in UTC as the billing periods are, e.g. "Dec 11, 2:00 PM". */
function hourName(start: string): string {
  const formatter = new Intl.DateTimeFormat(currentLanguage(), {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
  return formatter.format(new Date(start));
}

/** A billing period's short name, for the chart's axis, and its full name. */
function periodNames(period: BudgetHistoryRow["period"], start: string): { label: string; name: string } {
  if (period === "hour") return { label: hourName(start), name: hourName(start) };
  const day = start.slice(0, 10);
  if (period === "month")
    return { label: periodLabel(day, "month"), name: periodName({ start: day, end: day }, "month") };
  const [dated] = datedPeriods([{ start: day }], period);
  return { label: periodLabel(day, period), name: periodName(dated, period) };
}

/** A bar per billing period: its spending. */
export function budgetChartRows(row: BudgetHistoryRow): ChartRow[] {
  return row.periods.map((period) => ({ ...periodNames(row.period, period.start), value: period.actual }));
}

/** Whether a billing period reached the limit, as a cell. */
function overCell(period: BudgetHistoryPeriod): ReportCell {
  if (period.isOver) return { text: gettext("Over the limit"), csv: "yes" };
  return { text: "", csv: "no" };
}

/** An attached budget's billing periods, oldest first. */
export function budgetPeriodsTable(row: BudgetHistoryRow): ReportTable {
  const isCost = row.unit === "cost";
  return {
    title: gettext("Spending by billing period"),
    csvName: "periods",
    columns: [
      { header: gettext("Period"), csvHeader: "period_start" },
      {
        header: isCost ? gettext("Cost") : gettext("Tokens"),
        csvHeader: isCost ? "cost_usd" : "tokens",
        numeric: true,
      },
      { header: gettext("Share of limit"), csvHeader: "share", numeric: true, summable: false },
      { header: gettext("Limit"), csvHeader: "is_over" },
    ],
    rows: row.periods.map((period) => [
      { text: periodNames(row.period, period.start).name, csv: period.start },
      isCost ? costCell(period.actual) : integerCell(Math.round(period.actual)),
      limitShareCell(period.percent),
      overCell(period),
    ]),
    totals: null,
    empty: gettext("No billing periods."),
  };
}
