/**
 * CredentialsReports React Component
 *
 * The Credentials report: the Secrets and Smarter API keys of the users whom the user may see, those that expired, are
 * about to, or aren't used first. See smarter.apps.account.reports.credentials in the Smarter backend, which never sends
 * a credential's value, nor any part of it. The console's Reports page renders it for its Credentials subject.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - onSelectUser ((userProfileId: number) => void, optional): Opens the detail of a credential's owner.
 *
 * Usage:
 * <CredentialsReports sessionContext={sessionContext} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { NO_PRINT_CLASS, PrintableReport, ReportStatus, ReportTableView, StatSummary } from "@smarter/common/reports";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import type { CredentialsReport } from "./contract.gen";
import { CREDENTIALS_QUERY_KEY, fetchCredentials } from "./lib/api";
import {
  credentialStatusNames,
  credentialsTable,
  statusCount,
  type CredentialFilter,
  type CredentialStatus,
} from "./lib/credentials";

export interface CredentialsReportsProps {
  sessionContext: SessionContext;
  onSelectUser?: (userProfileId: number) => void;
}

/** What the statuses mean, and what they can't tell. */
function Notes({ report }: { report: CredentialsReport }) {
  return (
    <div className="smarter-report-muted">
      <div>
        {interpolate(
          gettext(
            "Expiring: within %(expiring)s days. Idle: not used for %(idle)s days. A Secret that a resource is " +
              "attached to is neither idle nor never used.",
          ),
          { expiring: report.expiringWithinDays, idle: report.idleAfterDays },
        )}
      </div>
      <div>
        {gettext("Some uses of a Secret aren't recorded, e.g. a Proxy's, so check before you delete one as unused.")}
      </div>
      {report.scope === "own" && <div>{gettext("You see only your own credentials.")}</div>}
    </div>
  );
}

/** The menu of the statuses, each with how many credentials have it. */
function StatusFilter({
  report,
  value,
  onChange,
}: {
  report: CredentialsReport;
  value: CredentialFilter;
  onChange: (value: CredentialFilter) => void;
}) {
  const id = useId();
  const names = credentialStatusNames();
  return (
    <div className={`smarter-report-control smarter-report-control-inline ${NO_PRINT_CLASS}`}>
      <label htmlFor={id}>{gettext("Show")}</label>
      <select
        id={id}
        className="form-select form-select-sm w-auto"
        value={value}
        onChange={(event) => onChange(event.target.value as CredentialFilter)}
      >
        <option value="all">{gettext("All")}</option>
        {(Object.keys(names) as CredentialStatus[]).map((status) => (
          <option key={status} value={status}>
            {interpolate(gettext("%(name)s (%(count)s)"), {
              name: names[status],
              count: statusCount(report.totals, status),
            })}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CredentialsReports({ sessionContext, onSelectUser }: CredentialsReportsProps) {
  const [filter, setFilter] = useState<CredentialFilter>("all");
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [CREDENTIALS_QUERY_KEY],
      queryFn: ({ signal }) => fetchCredentials(sessionContext, signal),
    },
    queryClient,
  );
  const report = query.data;
  const names = credentialStatusNames();
  const table = report && credentialsTable(report, filter, onSelectUser);
  return (
    <div id="credentials-report" className="smarter-reports">
      <ReportStatus isPending={query.isPending} error={query.error} />
      {report && table && (
        <PrintableReport
          heading={gettext("Credentials")}
          printTitle={gettext("Credentials")}
          details={<Notes report={report} />}
        >
          <StatSummary
            stats={[
              { value: formatCount(report.totals.secrets), label: gettext("Secrets") },
              { value: formatCount(report.totals.apiKeys), label: gettext("API keys") },
              { value: formatCount(report.totals.expired), label: names.expired },
              { value: formatCount(report.totals.expiring), label: names.expiring },
              { value: formatCount(report.totals.neverUsed), label: names.never_used },
              { value: formatCount(report.totals.idle), label: names.idle },
            ]}
          />
          <StatusFilter report={report} value={filter} onChange={setFilter} />
          <ReportTableView table={table} fileName={`${table.csvName}.csv`} />
        </PrintableReport>
      )}
    </div>
  );
}

export default CredentialsReports;
