/**
 * LLMHostReports React Component
 *
 * The LLMHosts report: the LLMHosts of the users whom the user may see, as they are now, what each did over a range of
 * days, the last 30 at first, what the nodes of their LLMHostComputes cost, and the range's latest events. See
 * smarter.apps.backoffice.llmhost.reports.hosts in the Smarter backend. The console's Reports page renders it for its LLMHosts
 * subject.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 *
 * Usage:
 * <LLMHostReports sessionContext={sessionContext} />
 */
import {
  formatCost,
  formatCount,
  gettext,
  interpolate,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import {
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  StatSummary,
  type RangeQuery,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { LLMHostsReport } from "./contract.gen";
import { fetchLLMHostsReport, LLMHOSTS_REPORT_QUERY_KEY } from "./lib/api";
import { activityTable, computesTable, COST_METRICS, costPeriodsTable, eventsTable, hostsTable } from "./lib/reports";

export interface LLMHostReportsProps {
  sessionContext: SessionContext;
}

/** The name of the report, for its CSV files' names. */
const REPORT_NAME = "llmhosts";

const FIRST_QUERY: RangeQuery = { granularity: "day", start: null, end: null };

/** What the reader of the report needs to know: its range, and what its costs and hours are. */
function Notes({ report }: { report: LLMHostsReport }) {
  return (
    <div className="smarter-report-muted">
      <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
      <div>
        {gettext(
          "Smarter charges for a compute's nodes, to its owner. An LLMHost's own cost is an estimate, from its share of " +
            "a node. Hours come from the status checks, so they are approximate.",
        )}
      </div>
      {report.scope === "own" && <div>{gettext("You see only your own LLMHosts.")}</div>}
    </div>
  );
}

export function LLMHostReports({ sessionContext }: LLMHostReportsProps) {
  const [query, setQuery] = useState<RangeQuery>(FIRST_QUERY);
  const queryClient = useSmarterQueryClient();
  const reportQuery = useQuery(
    {
      queryKey: [LLMHOSTS_REPORT_QUERY_KEY, query.granularity, query.start, query.end],
      queryFn: ({ signal }) => fetchLLMHostsReport(sessionContext, query, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = reportQuery.data;
  return (
    <div id="llmhosts-report" className="smarter-reports">
      <RangeControls query={query} onChange={setQuery} hasGranularity hasMonths />
      <ReportStatus isPending={reportQuery.isPending} error={reportQuery.error} />
      {report && (
        <PrintableReport
          heading={gettext("LLMHosts")}
          printTitle={interpolate(gettext("LLMHosts, %(start)s to %(end)s"), { start: report.start, end: report.end })}
          details={<Notes report={report} />}
        >
          <StatSummary
            stats={[
              { value: formatCount(report.totals.llmhosts), label: gettext("LLMHosts") },
              { value: formatCount(report.totals.deployed), label: gettext("Deployed") },
              { value: formatCount(report.totals.active), label: gettext("Active") },
              { value: formatCount(report.totals.inError), label: gettext("In error") },
              { value: formatCount(report.totals.gpus), label: gettext("GPUs in use") },
              { value: formatCost(report.totals.costPerHour), label: gettext("Cost per hour now") },
              { value: formatCost(report.totals.computeCost), label: gettext("Compute cost") },
            ]}
          />
          {/* on a row of its own: it has many columns. */}
          <ReportTables tables={[hostsTable(report)]} resourceName={REPORT_NAME} report={report} />
          <PeriodTrend periods={report.periods} granularity={report.granularity} metrics={COST_METRICS} />
          <ReportTables tables={[computesTable(report)]} resourceName={REPORT_NAME} report={report} />
          <ReportTables
            tables={[activityTable(report), costPeriodsTable(report)]}
            resourceName={REPORT_NAME}
            report={report}
          />
          <ReportTables tables={[eventsTable(report)]} resourceName={REPORT_NAME} report={report} />
        </PrintableReport>
      )}
    </div>
  );
}

export default LLMHostReports;
