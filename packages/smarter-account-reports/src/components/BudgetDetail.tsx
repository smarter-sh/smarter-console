/**
 * BudgetDetail React Component
 *
 * One budget of a resource: its limits, its status, when a limit was last reached and its warning last sent, and the
 * resource's spending in its last billing periods, as a chart and a table.
 *
 * Props:
 * - row (BudgetHistoryRow | null): The budget, or null for one that the user may not see, or that was detached.
 * - onBack (() => void): Returns to every budget.
 */
import { gettext, interpolate } from "@smarter/common";
import {
  BackButton,
  formatPercent,
  formatWhen,
  PrintableReport,
  ReportTableView,
  ReportTerms,
  TrendChart,
  type ReportTerm,
} from "@smarter/common/reports";

import type { BudgetHistoryRow } from "../contract.gen";
import {
  budgetActionName,
  budgetChartRows,
  budgetPeriodName,
  budgetPeriodsTable,
  budgetResourceName,
  budgetStatus,
  budgetStatusNames,
  formatAmount,
  resourceKindName,
} from "../lib/budgets";

export interface BudgetDetailProps {
  row: BudgetHistoryRow | null;
  onBack: () => void;
}

/** Spending against a limit, e.g. "$12.50 of $10.00 (125%)". */
function spendingText(unit: BudgetHistoryRow["unit"], actual: number, limit: number, percent: number): string {
  return interpolate(gettext("%(actual)s of %(limit)s (%(share)s)"), {
    actual: formatAmount(unit, actual),
    limit: formatAmount(unit, limit),
    share: formatPercent(percent / 100),
  });
}

/** What the budget is, and where its resource stands against it now. */
function budgetTerms(row: BudgetHistoryRow): ReportTerm[] {
  const never = gettext("Never");
  const terms: ReportTerm[] = [
    { term: gettext("Kind"), value: resourceKindName(row.resourceKind) },
    { term: gettext("Status"), value: budgetStatusNames()[budgetStatus(row)] },
    { term: gettext("Period"), value: budgetPeriodName(row.period) },
    { term: gettext("At the limit"), value: budgetActionName(row.action) },
  ];
  if (row.periodicLimit !== null && row.periodicPercent !== null) {
    const value = spendingText(row.unit, row.periodicActual, row.periodicLimit, row.periodicPercent);
    terms.push({ term: gettext("This period"), value });
  }
  if (row.absoluteLimit !== null && row.absoluteActual !== null && row.absolutePercent !== null) {
    const value = spendingText(row.unit, row.absoluteActual, row.absoluteLimit, row.absolutePercent);
    terms.push({ term: gettext("In total"), value });
  }
  terms.push(
    { term: gettext("Applies since"), value: formatWhen(row.startDate) },
    { term: gettext("Expires"), value: row.expiresAt ? formatWhen(row.expiresAt) : never },
    { term: gettext("Limit last reached"), value: row.exceededAt ? formatWhen(row.exceededAt) : never },
    { term: gettext("Warning last sent"), value: row.warnedAt ? formatWhen(row.warnedAt) : never },
  );
  return terms;
}

/** What the reader of the history needs to know. */
function Notes({ row }: { row: BudgetHistoryRow }) {
  return (
    <div className="smarter-report-muted">
      <div>
        {gettext("Billing periods are in UTC, and compared with the budget's limit as it is now, not as it was then.")}
      </div>
      {row.period === "hour" && (
        <div>{gettext("An hourly budget's periods are this month's: older usage is kept by day.")}</div>
      )}
    </div>
  );
}

export function BudgetDetail({ row, onBack }: BudgetDetailProps) {
  if (!row) {
    return (
      <>
        <BackButton label={gettext("Back to the budgets")} onBack={onBack} />
        <div className="alert alert-warning" role="alert">
          {gettext("No such budget: it may have been removed from the resource.")}
        </div>
      </>
    );
  }
  const resource = budgetResourceName(row);
  const heading = `${row.budgetName} · ${resource}`;
  const isCost = row.unit === "cost";
  return (
    <>
      <BackButton label={gettext("Back to the budgets")} onBack={onBack} />
      <PrintableReport heading={heading} printTitle={heading} details={<Notes row={row} />}>
        <ReportTerms terms={budgetTerms(row)} />
        <TrendChart
          title={gettext("Spending by billing period")}
          rows={budgetChartRows(row)}
          metric={row.unit}
          metricLabel={isCost ? gettext("Cost") : gettext("Tokens")}
        />
        <ReportTableView table={budgetPeriodsTable(row)} fileName={`budget-${row.budgetName}-${resource}.csv`} />
      </PrintableReport>
    </>
  );
}

export default BudgetDetail;
