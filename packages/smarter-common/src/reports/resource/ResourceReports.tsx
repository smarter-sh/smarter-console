/**
 * ResourceReports React Component
 *
 * The Reports tab of an LLMClient's, API key's, Custom Domain's, LLM tool's, Extension's or MCPClient's detail: the
 * reports of its usage that the backend's resource usage reports build (smarter.lib.reports.engine), from what
 * Smarter journals and charges anyway. The tab is ../UsageReports, which draws the menu, the parameters and the
 * printable document; this component gives it the reports (see ./reports): usage by period, the Top 10, and one
 * report per breakdown that applies to the resource's kind, which the report itself names.
 *
 * Who sees what is the backend's decision: an account's admins see every user and key of their account, other users
 * see their own requests only (the report's scope is then "own", and there is no report by user), and only a
 * superuser sees other accounts' (scope "all", which the report by account needs).
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - kind (ResourceReportKind): The resource's kind, e.g. "llmclient", which chooses the api's url.
 * - resourceId (string): The resource's id in the api's urls: its id, an API key's key id, or an Extension's slug.
 *
 * Usage:
 * <ResourceReports sessionContext={sessionContext} kind="llmclient" resourceId={String(llmclient.id)} />
 */
import { formatCost, formatCount } from "../../components/ApiKeyManager/format";
import { gettext, interpolate, ngettext } from "../../lib/i18n";
import type { SessionContext } from "../../lib/Types";
import { PeriodTrend } from "../charts";
import { ReportTables, StatSummary } from "../tables";
import { UsageReports, type ReportBodyContext } from "../UsageReports";

import { fetchUsageReport, RESOURCE_USAGE_QUERY_KEY, type ResourceReportKind } from "./api";
import type { ResourceUsageReport, ResourceUsageTotals } from "./contract.gen";
import {
  isResourceReportOffered,
  RESOURCE_METRICS,
  RESOURCE_REPORTS,
  resourceReportTables,
  whyNotResourceReport,
  type ResourceMetric,
  type ResourceReportDefinition,
  type ResourceReportKindOfReport,
} from "./reports";

export interface ResourceReportsProps {
  sessionContext: SessionContext;
  kind: ResourceReportKind;
  resourceId: string;
}

/** The range's totals, and a note on the calls whose cost is unknown. */
export function ResourceTotals({ totals }: { totals: ResourceUsageTotals }) {
  const unpriced = totals.unpricedCalls;
  return (
    <>
      <StatSummary
        stats={[
          { value: formatCount(totals.requests), label: gettext("Requests") },
          { value: formatCount(totals.errors), label: gettext("Errors") },
          { value: formatCount(totals.calls), label: gettext("Calls") },
          { value: formatCount(totals.totalTokens), label: gettext("Tokens") },
          { value: formatCost(totals.cost), label: gettext("Cost") },
        ]}
      />
      {unpriced > 0 && (
        <p className="smarter-report-muted mb-0">
          {interpolate(
            ngettext(
              "%(count)s call used a model that has no LLM price, so its cost counts as $0.",
              "%(count)s calls used models that have no LLM price, so their cost counts as $0.",
              unpriced,
            ),
            { count: unpriced },
          )}
        </p>
      )}
    </>
  );
}

/** A report's body: the totals, a chart for the usage per period, and its tables. */
function ReportBody({
  kind,
  report,
  rankBy,
}: ReportBodyContext<ResourceReportKindOfReport, ResourceMetric, ResourceUsageReport>) {
  return (
    <>
      <ResourceTotals totals={report.totals} />
      {kind === "period" && (
        <PeriodTrend periods={report.periods} granularity={report.granularity} metrics={RESOURCE_METRICS} />
      )}
      <ReportTables
        tables={resourceReportTables(kind, report, rankBy)}
        resourceName={report.resourceName}
        report={report}
      />
    </>
  );
}

export function ResourceReports({ sessionContext, kind, resourceId }: ResourceReportsProps) {
  return (
    <UsageReports<ResourceReportDefinition, ResourceMetric, ResourceUsageReport>
      queryKey={[RESOURCE_USAGE_QUERY_KEY, kind, resourceId]}
      fetchReport={(query, signal) => fetchUsageReport(sessionContext, kind, resourceId, query, signal)}
      reports={RESOURCE_REPORTS}
      rankingMetrics={RESOURCE_METRICS}
      whyNot={whyNotResourceReport}
      isOffered={isResourceReportOffered}
      resourceName={(report) => report.resourceName}
      subject={(report, range) => `${report.resourceName} · ${range}`}
      ownScopeNote={gettext("Your own requests only.")}
      renderBody={(context) => <ReportBody {...context} />}
    />
  );
}

export default ResourceReports;
