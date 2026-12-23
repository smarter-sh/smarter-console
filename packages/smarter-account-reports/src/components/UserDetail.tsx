/**
 * UserDetail React Component
 *
 * One user's detail: who they are (their account, status, role, when they joined and last signed in), their lifetime
 * usage, their usage by month over a range (the last 12 months by default), as a chart and a table, and the resources
 * that they own, each with its own lifetime usage. See smarter.apps.core.account.reports.users in the Smarter backend.
 *
 * Whose detail may be read is the backend's decision: a user whom the signed-in user may not see is not found.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - userProfileId (number): The user's profile id.
 * - onBack (() => void, optional): Returns to the user list; without it, there is no Back button.
 *
 * Usage:
 * <UserDetail sessionContext={sessionContext} userProfileId={7} onBack={() => setUser(null)} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  BackButton,
  formatWhen,
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  ReportTerms,
  StatSummary,
  type ReportTerm,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { UserDetailQuery, UserDetailReport } from "../contract.gen";
import { fetchUserDetail, USER_DETAIL_QUERY_KEY } from "../lib/api";
import { CHART_METRICS, monthsTable, resourcesTable, SUBJECT_NAME, usageCells } from "../lib/reports";

export interface UserDetailProps {
  sessionContext: SessionContext;
  userProfileId: number;
  onBack?: () => void;
}

/** Who the user is: a ReportTerms. */
function Profile({ report }: { report: UserDetailReport }) {
  const lastLogin = report.lastLogin ? formatWhen(report.lastLogin) : gettext("Never");
  const role = report.isAccountAdmin ? gettext("Administrator") : gettext("Member");
  const status = report.isActive ? gettext("Active") : gettext("Inactive");
  const terms: ReportTerm[] = [
    { term: gettext("Name"), value: report.fullName || "—" },
    { term: gettext("Email"), value: report.email || "—" },
    { term: gettext("Account"), value: `${report.companyName} (${report.accountNumber})` },
    { term: gettext("Role"), value: role },
    { term: gettext("Status"), value: status },
    { term: gettext("Joined"), value: formatWhen(report.dateJoined) },
    { term: gettext("Last login"), value: lastLogin },
  ];
  return <ReportTerms terms={terms} />;
}

/** The user's lifetime usage. */
export function LifetimeTotals({ report }: { report: UserDetailReport }) {
  const lifetime = report.lifetime;
  return (
    <StatSummary
      stats={[
        { value: formatCount(lifetime.requests), label: gettext("Lifetime requests") },
        { value: formatCount(lifetime.totalTokens), label: gettext("Lifetime tokens") },
        { value: usageCells(lifetime)[2].text, label: gettext("Lifetime cost") },
        { value: formatCount(report.resources.length), label: gettext("Resources owned") },
      ]}
    />
  );
}

export function UserDetail({ sessionContext, userProfileId, onBack }: UserDetailProps) {
  const [range, setRange] = useState<UserDetailQuery>({ start: null, end: null });
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [USER_DETAIL_QUERY_KEY, userProfileId, range.start, range.end],
      queryFn: ({ signal }) => fetchUserDetail(sessionContext, userProfileId, range, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="account-user-detail">
      {onBack && <BackButton label={gettext("Back to the users")} onBack={onBack} />}
      <ReportStatus isPending={query.isPending} error={query.error} />
      {report && (
        <PrintableReport
          heading={report.username}
          printTitle={`${report.username} — ${report.start} – ${report.end}`}
          details={<div className="smarter-report-muted">{report.companyName || report.accountNumber}</div>}
        >
          <Profile report={report} />
          <LifetimeTotals report={report} />
          <h4 className="mt-6 mb-4">
            {interpolate(gettext("Usage by month, %(start)s to %(end)s"), { start: report.start, end: report.end })}
          </h4>
          <RangeControls query={range} onChange={setRange} />
          <PeriodTrend periods={report.months} granularity="month" metrics={CHART_METRICS} />
          <ReportTables
            tables={[monthsTable(report), resourcesTable(report)]}
            resourceName={`${SUBJECT_NAME}-${report.username}`}
            report={report}
          />
        </PrintableReport>
      )}
    </div>
  );
}

export default UserDetail;
