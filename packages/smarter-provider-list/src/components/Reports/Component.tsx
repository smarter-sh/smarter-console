/**
 * Reports React Component
 *
 * The Reports tab of a Provider's detail (see TabbedListView and ResourceDetail in @smarter/common): reports of the
 * calls that Smarter made to the Provider, from its LLMClients, Proxies and Guardrails, their tokens and cost, and,
 * for a superuser, what the provider itself billed. See smarter.apps.backoffice.provider.api.web.reports.usage in the Smarter
 * backend, which builds the usage report that each of them shows a part of.
 *
 * The tab is @smarter/common/reports' UsageReports, which draws the menu, the parameters and the printable document;
 * this component gives it the reports (see ./reports): usage by period, API key, user, account, model and source, the
 * Top 10, and, for a superuser, the provider's billing, and draws each one's totals, chart and tables.
 *
 * Who sees what is the backend's decision: an account's admins see every user and key of their account, other
 * users see their own calls only (the report's scope is then "own", and there is no report by user), and only a
 * superuser sees other accounts' (scope "all", which the report by account needs), and the provider's billing.
 *
 * ProviderReports is the same reports, of a Provider named by its id, for a page that has no Provider object, e.g.
 * the console's Reports page.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - object (Provider): The Provider.
 *
 * Usage:
 * <Reports sessionContext={sessionContext} object={provider} onRequery={onRequery} />
 * <ProviderReports sessionContext={sessionContext} providerId={provider.id} />
 */
import { formatCost, formatCount, formatDateTime, gettext, interpolate, ngettext } from "@smarter/common";
import type { SessionContext } from "@smarter/common";
import {
  periodChartRows,
  PeriodTrend,
  ReportTables,
  StatSummary,
  TrendChart,
  UsageReports,
  type ReportBodyContext,
} from "@smarter/common/reports";

import type { ProviderDetailViewProps } from "../../lib/Types";
import type { ProviderBilling, ProviderUsageReport } from "../../contract.gen";

import { fetchUsageReport, PROVIDER_USAGE_QUERY_KEY } from "./api";
import { METRICS, type Metric } from "./format";
import {
  billingNotice,
  isOffered,
  REPORTS,
  reportTables,
  whyNot,
  type ProviderReportDefinition,
  type ReportKind,
} from "./reports";

/**
 * What the recorded cost is, and isn't, for a superuser: the provider's bill for the same days beside it, or why it
 * can't be shown. A user's or key's filter narrows the report's totals, but not the bill, so this compares the bill
 * with everything that Smarter recorded.
 */
function BilledNote({ billing, providerName }: { billing: ProviderBilling; providerName: string }) {
  const notice = billingNotice(billing, providerName);
  if (notice !== null) return <p className="smarter-report-muted mb-0">{notice}</p>;
  const costs = { billed: formatCost(billing.billedCost), recorded: formatCost(billing.recordedCost) };
  // the provider reports its costs hours late, so a recent range can have more recorded than billed.
  const message =
    billing.unrecordedCost > 0
      ? interpolate(
          gettext(
            "The provider billed %(billed)s for these days, for its whole organization. This platform recorded %(recorded)s. The other %(unrecorded)s is not in this report: the Provider billing report shows the API keys and line items of the whole bill.",
          ),
          { ...costs, unrecorded: formatCost(billing.unrecordedCost) },
        )
      : interpolate(
          gettext("The provider has billed %(billed)s so far for these days. This platform recorded %(recorded)s."),
          costs,
        );
  return (
    <div className="alert alert-info py-2 mb-0" role="status">
      {message}
    </div>
  );
}

/**
 * The usage's totals, a note on the calls whose cost is unknown, and, for a superuser, how the cost compares with the
 * provider's bill. The cost is named as Smarter's record, because it is never the provider's bill.
 */
function UsageSummary({ report }: { report: ProviderUsageReport }) {
  const unpriced = report.totals.unpricedRequests;
  return (
    <>
      <StatSummary
        stats={[
          { value: formatCount(report.totals.requests), label: gettext("Calls") },
          { value: formatCount(report.totals.totalTokens), label: gettext("Tokens") },
          { value: formatCost(report.totals.cost), label: gettext("Cost recorded by Smarter") },
        ]}
      />
      {report.billing && <BilledNote billing={report.billing} providerName={report.providerName} />}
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

/**
 * The provider's billing: what it billed, what Smarter recorded, and the difference, its trend by day, or why it
 * isn't shown, e.g. the Secret to create for the provider's admin API key.
 */
function BillingSummary({ billing, providerName }: { billing: ProviderBilling; providerName: string }) {
  const notice = billingNotice(billing, providerName);
  if (notice !== null) {
    return (
      <>
        <div className="alert alert-warning py-2 mb-0" role="status">
          {notice}
        </div>
        <StatSummary stats={[{ value: formatCost(billing.recordedCost), label: gettext("Recorded by Smarter") }]} />
      </>
    );
  }
  const days = billing.days.map((day) => ({ start: day.day, end: day.day, cost: day.cost }));
  const fetched = billing.fetchedAt ? formatDateTime(billing.fetchedAt) : "";
  return (
    <>
      <StatSummary
        stats={[
          { value: formatCost(billing.billedCost), label: gettext("Billed by the provider") },
          { value: formatCost(billing.recordedCost), label: gettext("Recorded by Smarter") },
          { value: formatCost(billing.unrecordedCost), label: gettext("Not recorded by Smarter") },
        ]}
      />
      <p className="smarter-report-muted mb-0">
        {gettext(
          "The provider bills its whole organization: every API key and project, Smarter's and others'. What Smarter didn't record was used outside this platform (another deployment, a test run, a developer's tool, or a leaked key), by models without an LLM price, or is a fee that isn't charged by the token, such as web search. A provider reports its costs some hours late, so the last day may be incomplete.",
        )}
        {fetched &&
          ` ${interpolate(gettext("Read from %(vendor)s at %(when)s."), { vendor: billing.vendor, when: fetched })}`}
      </p>
      <TrendChart
        title={gettext("Billed per day")}
        rows={periodChartRows(days, "day", (day) => day.cost)}
        metric="cost"
        metricLabel={gettext("Billed")}
      />
    </>
  );
}

/** A report's body: the totals, or the provider's billing, a chart for the usage per period, and its tables. */
function ReportBody({ kind, report, rankBy }: ReportBodyContext<ReportKind, Metric, ProviderUsageReport>) {
  return (
    <>
      {kind === "billing" ? (
        report.billing && <BillingSummary billing={report.billing} providerName={report.providerName} />
      ) : (
        <UsageSummary report={report} />
      )}
      {kind === "period" && <PeriodTrend periods={report.periods} granularity={report.granularity} metrics={METRICS} />}
      <ReportTables tables={reportTables(kind, report, rankBy)} resourceName={report.providerName} report={report} />
    </>
  );
}

export interface ProviderReportsProps {
  sessionContext: SessionContext;
  /** The Provider's id. */
  providerId: number;
}

/** A Provider's reports, by its id. */
export function ProviderReports({ sessionContext, providerId }: ProviderReportsProps) {
  return (
    <UsageReports<ProviderReportDefinition, Metric, ProviderUsageReport>
      queryKey={[PROVIDER_USAGE_QUERY_KEY, providerId]}
      fetchReport={(query, signal) => fetchUsageReport(sessionContext, providerId, query, signal)}
      reports={REPORTS}
      rankingMetrics={METRICS}
      whyNot={whyNot}
      isOffered={isOffered}
      resourceName={(report) => report.providerName}
      subject={(report, range) =>
        interpolate(gettext("Provider %(name)s · %(range)s"), { name: report.providerName, range })
      }
      ownScopeNote={gettext("Your own calls only.")}
      renderBody={(context) => <ReportBody {...context} />}
    />
  );
}

/** The Reports tab of a Provider's detail. */
function Reports({ sessionContext, object: provider }: ProviderDetailViewProps) {
  return <ProviderReports sessionContext={sessionContext} providerId={provider.id} />;
}

export default Reports;
