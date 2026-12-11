/**
 * AccountDetail React Component
 *
 * One account's detail: its attributes (number, status, parent, address, language, timezone, currency, when it was
 * created and last active), its users, its LLMClients that aren't deployed and its lifetime usage, as figures; its
 * usage by month over a range (the last 12 months by default), as a chart and a table; how many of each kind of
 * resource its users own; and their latest commands, as the dashboard's Recent Activity lists them. See
 * smarter.apps.account.reports.accounts in the Smarter backend.
 *
 * Whose detail may be read is the backend's decision: a superuser any account's, an account's administrator their
 * own; any other account is not found.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - accountId (number): The account's id.
 * - onBack (() => void, optional): Returns to the account summary; without it, there is no Back button.
 *
 * Usage:
 * <AccountDetail sessionContext={sessionContext} accountId={3} onBack={() => setAccount(null)} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  formatWhen,
  NO_PRINT_CLASS,
  PeriodTrend,
  PrintableReport,
  ReportTables,
  StatSummary,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { AccountDetailQuery, AccountDetailReport } from "../contract.gen";
import { ACCOUNT_DETAIL_QUERY_KEY, fetchAccountDetail } from "../lib/api";
import {
  activityTable,
  addressText,
  CHART_METRICS,
  monthsTable,
  resourceCountsTable,
  usageCells,
} from "../lib/reports";

import { RangeControls } from "./RangeControls";

export interface AccountDetailProps {
  sessionContext: SessionContext;
  accountId: number;
  onBack?: () => void;
}

/** The account's attributes: a list of terms and their values. */
function Attributes({ report }: { report: AccountDetailReport }) {
  const never = gettext("Never");
  const terms: { term: string; value: string }[] = [
    { term: gettext("Account number"), value: report.accountNumber || "—" },
    { term: gettext("Status"), value: report.isActive ? gettext("Active") : gettext("Inactive") },
    { term: gettext("Default account"), value: report.isDefaultAccount ? gettext("Yes") : gettext("No") },
    { term: gettext("Parent"), value: report.parent ?? "—" },
    { term: gettext("Created"), value: formatWhen(report.createdAt) },
    { term: gettext("Last changed"), value: formatWhen(report.updatedAt) },
    { term: gettext("Last login"), value: report.lastLogin ? formatWhen(report.lastLogin) : never },
    { term: gettext("Last activity"), value: report.lastActivity ? formatWhen(report.lastActivity) : never },
    { term: gettext("Phone"), value: report.phoneNumber || "—" },
    { term: gettext("Address"), value: addressText(report) || "—" },
    { term: gettext("Language"), value: report.language || "—" },
    { term: gettext("Timezone"), value: report.timezone || "—" },
    { term: gettext("Currency"), value: report.currency || "—" },
  ];
  return (
    <dl className="row fs-7 mb-6">
      {terms.map(({ term, value }) => (
        <div key={term} className="col-sm-6 col-lg-4 d-flex gap-2 mb-2">
          <dt className="text-muted fw-semibold">{term}</dt>
          <dd className="mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The account's figures, as the dashboard shows a user's: its users, resources, pending deployments and usage. */
export function AccountFigures({ report }: { report: AccountDetailReport }) {
  const lifetime = report.lifetime;
  let resources = 0;
  for (const resource of report.resources) resources += resource.count;
  return (
    <StatSummary
      stats={[
        { value: formatCount(report.users), label: gettext("Users") },
        { value: formatCount(resources), label: gettext("Resources") },
        { value: formatCount(report.pendingDeployments), label: gettext("Pending deployments") },
        { value: formatCount(lifetime.requests), label: gettext("Lifetime requests") },
        { value: formatCount(lifetime.totalTokens), label: gettext("Lifetime tokens") },
        { value: usageCells(lifetime)[2].text, label: gettext("Lifetime cost") },
      ]}
    />
  );
}

export function AccountDetail({ sessionContext, accountId, onBack }: AccountDetailProps) {
  const [range, setRange] = useState<AccountDetailQuery>({ start: null, end: null });
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [ACCOUNT_DETAIL_QUERY_KEY, accountId, range.start, range.end],
      queryFn: ({ signal }) => fetchAccountDetail(sessionContext, accountId, range, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="account-detail">
      {onBack && (
        <button type="button" className={`btn btn-sm btn-light mb-5 ${NO_PRINT_CLASS}`} onClick={onBack}>
          <i className="ki-outline ki-arrow-left fs-5" aria-hidden="true" />
          {gettext("Back to the accounts")}
        </button>
      )}
      {query.isPending && <p className="text-muted">{gettext("Loading…")}</p>}
      {query.isError && (
        <div className="alert alert-danger" role="alert">
          {query.error.message}
        </div>
      )}
      {report && (
        <PrintableReport
          heading={report.companyName || report.accountNumber}
          printTitle={`${report.companyName || report.accountNumber} — ${report.start} – ${report.end}`}
          details={<div className="smarter-report-muted">{report.accountNumber}</div>}
        >
          <Attributes report={report} />
          <AccountFigures report={report} />
          <h4 className="mt-6 mb-4">
            {interpolate(gettext("Usage by month, %(start)s to %(end)s"), { start: report.start, end: report.end })}
          </h4>
          <RangeControls range={range} onChange={setRange} />
          <PeriodTrend periods={report.months} granularity="month" metrics={CHART_METRICS} />
          <ReportTables
            tables={[monthsTable(report), resourceCountsTable(report), activityTable(report)]}
            resourceName={`account-${report.accountNumber || report.accountId}`}
            report={report}
          />
        </PrintableReport>
      )}
    </div>
  );
}

export default AccountDetail;
