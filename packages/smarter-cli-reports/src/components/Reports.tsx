/**
 * Reports React Component
 *
 * The Reports tab of the CLI Activity page: reports of how the Smarter api is used through the cli, across every kind
 * of resource. See smarter.apps.backoffice.api.reports.usage in the Smarter backend, which builds the usage report that each of
 * them shows a part of, from the journal's entries.
 *
 * The tab is @smarter/common/reports' UsageReports, which draws the menu, the parameters and the printable document;
 * this component gives it the reports (see ../lib/reports): activity by period, the Top 10, commands, kinds of
 * resource, users, API keys, accounts, resources and failures, and draws each one's totals, chart and tables.
 *
 * Who sees what is the backend's decision: an account's admins see every user and key of their account, other users
 * see their own commands only (the report's scope is then "own", and there is no report by user), and only a
 * superuser sees other accounts' (scope "all", which the report by account needs).
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 *
 * Usage:
 * <Reports sessionContext={sessionContext} />
 */
import { formatCount, gettext, interpolate, type SessionContext } from "@smarter/common";
import { PeriodTrend, ReportTables, StatSummary, UsageReports, type ReportBodyContext } from "@smarter/common/reports";

import type { CliUsageReport, CliUsageTotals } from "../contract.gen";
import { CLI_USAGE_QUERY_KEY, fetchUsageReport } from "../lib/api";
import {
  CHART_METRICS,
  METRICS,
  REPORTS,
  reportTables,
  SUBJECT_NAME,
  whyNot,
  type CliReportDefinition,
  type Metric,
  type ReportKind,
} from "../lib/reports";

export interface ReportsProps {
  sessionContext: SessionContext;
}

/** The range's totals. */
export function CliTotals({ totals }: { totals: CliUsageTotals }) {
  return (
    <StatSummary
      stats={[
        { value: formatCount(totals.requests), label: gettext("Commands") },
        { value: formatCount(totals.errors), label: gettext("Errors") },
        { value: formatCount(totals.users), label: gettext("Users") },
        { value: formatCount(totals.apiKeys), label: gettext("API keys") },
        { value: formatCount(totals.anonymous), label: gettext("Anonymous") },
      ]}
    />
  );
}

/** A report's body: the totals, a chart for the activity per period, and its tables. */
function ReportBody({ kind, report, rankBy }: ReportBodyContext<ReportKind, Metric, CliUsageReport>) {
  return (
    <>
      <CliTotals totals={report.totals} />
      {kind === "period" && (
        <PeriodTrend periods={report.periods} granularity={report.granularity} metrics={CHART_METRICS} />
      )}
      <ReportTables tables={reportTables(kind, report, rankBy)} resourceName={SUBJECT_NAME} report={report} />
    </>
  );
}

export function Reports({ sessionContext }: ReportsProps) {
  return (
    <UsageReports<CliReportDefinition, Metric, CliUsageReport>
      queryKey={[CLI_USAGE_QUERY_KEY]}
      fetchReport={(query, signal) => fetchUsageReport(sessionContext, query, signal)}
      reports={REPORTS}
      rankingMetrics={METRICS}
      whyNot={whyNot}
      resourceName={() => SUBJECT_NAME}
      subject={(_report, range) => interpolate(gettext("Smarter cli · %(range)s"), { range })}
      ownScopeNote={gettext("Your own commands only.")}
      renderBody={(context) => <ReportBody {...context} />}
    />
  );
}

export default Reports;
