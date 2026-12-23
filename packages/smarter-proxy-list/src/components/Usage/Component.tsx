/**
 * Usage React Component
 *
 * The Reports tab of a Proxy's detail (see TabbedListView and ResourceDetail in @smarter/common): reports of the
 * requests that the Proxy forwarded, their tokens, cost and errors. See smarter.apps.backoffice.proxy.api.web.reports.usage in
 * the Smarter backend, which builds the usage report that each of them shows a part of.
 *
 * The tab is @smarter/common/reports' UsageReports, which draws the menu, the parameters and the printable document;
 * this component gives it the reports (see ./reports): usage by period, API key, user, account and model, the Top
 * 10, and errors, and draws each one's totals, chart and tables.
 *
 * Who sees what is the backend's decision: an account's admins see every user and key of their account, other
 * users see their own requests only (the report's scope is then "own", and there is no report by user), and only a
 * superuser sees other accounts' (scope "all", which the report by account needs).
 *
 * ProxyReports is the same reports, of a Proxy named by its id, for a page that has no Proxy object, e.g. the
 * console's Reports page.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - object (Proxy): The Proxy.
 *
 * Usage:
 * <Usage sessionContext={sessionContext} object={proxy} onRequery={onRequery} />
 * <ProxyReports sessionContext={sessionContext} proxyId={proxy.id} />
 */
import { formatCost, formatCount, gettext, interpolate } from "@smarter/common";
import type { SessionContext } from "@smarter/common";
import {
  PeriodChart,
  PeriodTrend,
  ReportTables,
  StatSummary,
  UsageReports,
  type ReportBodyContext,
} from "@smarter/common/reports";

import type { ProxyDetailViewProps } from "../../lib/Types";
import type { ProxyUsageReport } from "../../contract.gen";

import { fetchUsageReport, PROXY_USAGE_QUERY_KEY } from "./api";
import { formatErrorRate, METRICS, type Metric } from "./format";
import { REPORTS, reportTables, whyNot, type ProxyReportDefinition, type ReportKind } from "./reports";

/** A report's body: the range's totals, a chart for the reports per period, and its tables. */
function ReportBody({ kind, report, rankBy }: ReportBodyContext<ReportKind, Metric, ProxyUsageReport>) {
  return (
    <>
      <StatSummary
        stats={[
          { value: formatCount(report.totals.requests), label: gettext("Requests") },
          { value: formatCount(report.totals.totalTokens), label: gettext("Tokens") },
          { value: formatCost(report.totals.cost), label: gettext("Cost") },
          { value: formatErrorRate(report.totals), label: gettext("Error rate") },
        ]}
      />
      {kind === "period" && <PeriodTrend periods={report.periods} granularity={report.granularity} metrics={METRICS} />}
      {kind === "errors" && (
        <PeriodChart periods={report.periods} granularity={report.granularity} metric="errors" metrics={METRICS} />
      )}
      <ReportTables tables={reportTables(kind, report, rankBy)} resourceName={report.proxyName} report={report} />
    </>
  );
}

export interface ProxyReportsProps {
  sessionContext: SessionContext;
  /** The Proxy's id. */
  proxyId: number;
}

/** A Proxy's reports, by its id. */
export function ProxyReports({ sessionContext, proxyId }: ProxyReportsProps) {
  return (
    <UsageReports<ProxyReportDefinition, Metric, ProxyUsageReport>
      queryKey={[PROXY_USAGE_QUERY_KEY, proxyId]}
      fetchReport={(query, signal) => fetchUsageReport(sessionContext, proxyId, query, signal)}
      reports={REPORTS}
      rankingMetrics={METRICS}
      whyNot={whyNot}
      resourceName={(report) => report.proxyName}
      subject={(report, range) => interpolate(gettext("Proxy %(name)s · %(range)s"), { name: report.proxyName, range })}
      ownScopeNote={gettext("Your own requests only.")}
      renderBody={(context) => <ReportBody {...context} />}
    />
  );
}

/** The Reports tab of a Proxy's detail. */
function Usage({ sessionContext, object: proxy }: ProxyDetailViewProps) {
  return <ProxyReports sessionContext={sessionContext} proxyId={proxy.id} />;
}

export default Usage;
