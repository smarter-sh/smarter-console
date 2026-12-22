/**
 * BudgetReports React Component
 *
 * The Budgets reports: every budget that is attached to a resource that the user may see, those that are over a limit
 * now first, and, once one is chosen, its resource's spending in its last billing periods. See
 * smarter.apps.core.account.reports.budgets in the Smarter backend, which answers both at once.
 *
 * The console's Reports page renders it for its Budgets subject, and keeps the chosen budget in its query string, by
 * passing choice and onChoose; on its own, it keeps the choice itself.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - choice (string | null, optional): The id of the chosen budget's attachment to its resource; null for every budget.
 * - onChoose ((choice: string | null) => void, optional): Chooses a budget, or null for every one.
 *
 * Usage:
 * <BudgetReports sessionContext={sessionContext} />
 */
import { formatCount, gettext, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { PrintableReport, ReportStatus, ReportTableView, StatSummary } from "@smarter/common/reports";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { BudgetDetail } from "./components/BudgetDetail";
import type { BudgetHistoryReport } from "./contract.gen";
import { BUDGET_HISTORY_QUERY_KEY, fetchBudgetHistory } from "./lib/api";
import { budgetsTable } from "./lib/budgets";

export interface BudgetReportsProps {
  sessionContext: SessionContext;
  choice?: string | null;
  onChoose?: (choice: string | null) => void;
}

/** Every attached budget. */
function Budgets({ report, onChoose }: { report: BudgetHistoryReport; onChoose: (choice: string) => void }) {
  return (
    <PrintableReport
      heading={gettext("Budgets")}
      printTitle={gettext("Budgets")}
      details={
        <div className="smarter-report-muted">
          <div>
            {gettext(
              "Each past billing period is compared with the budget's limit as it is now, not as it was then. Spending " +
                "from before the budget was attached to the resource isn't counted.",
            )}
          </div>
          {report.scope === "own" && <div>{gettext("You see only your own budgets.")}</div>}
        </div>
      }
    >
      <StatSummary
        stats={[
          { value: formatCount(report.totals.attached), label: gettext("Resources with a budget") },
          { value: formatCount(report.totals.overNow), label: gettext("Over a limit now") },
          { value: formatCount(report.totals.locked), label: gettext("Locked") },
          { value: formatCount(report.totals.withOverruns), label: gettext("With periods over the limit") },
        ]}
      />
      <ReportTableView table={budgetsTable(report, (id) => onChoose(String(id)))} fileName="budgets.csv" />
    </PrintableReport>
  );
}

export function BudgetReports({ sessionContext, choice, onChoose }: BudgetReportsProps) {
  const [ownChoice, setOwnChoice] = useState<string | null>(null);
  const isControlled = onChoose !== undefined;
  const choose = isControlled ? onChoose : setOwnChoice;
  const chosen = isControlled ? (choice ?? null) : ownChoice;
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [BUDGET_HISTORY_QUERY_KEY],
      queryFn: ({ signal }) => fetchBudgetHistory(sessionContext, signal),
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="budget-reports" className="smarter-reports">
      <ReportStatus isPending={query.isPending} error={query.error} />
      {report && chosen === null && <Budgets report={report} onChoose={choose} />}
      {report && chosen !== null && (
        <BudgetDetail
          row={report.budgets.find((row) => String(row.constraintId) === chosen) ?? null}
          onBack={() => choose(null)}
        />
      )}
    </div>
  );
}

export default BudgetReports;
