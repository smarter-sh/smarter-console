/**
 * AccountSummary React Component
 *
 * The account summary: one row per account, by company name, with when it was created, when it was last active (its
 * last LLM call, or its users' last sign-in, whichever is later), its users, and its requests, tokens and cost in one
 * month, this month at first. The Account filter keeps the accounts whose company name contains its text, and
 * suggests them as the user types. See smarter.apps.account.reports.accounts in the Smarter backend.
 *
 * A superuser sees every account, an account's administrator their own; anyone else sees none, since an account's
 * usage is every one of its users'.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - onSelectAccount ((accountId: number) => void, optional): Opens an account's detail, from its company name.
 *
 * Usage:
 * <AccountSummary sessionContext={sessionContext} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  NO_PRINT_CLASS,
  periodName,
  PrintableReport,
  ReportTableView,
  StatSummary,
  tableCsvFileName,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import type { AccountSummaryReport } from "../contract.gen";
import { ACCOUNT_SUMMARY_QUERY_KEY, fetchAccountSummary } from "../lib/api";
import { summaryTable, usageCells } from "../lib/reports";
import { useDebounced } from "../lib/useDebounced";

import { AccountFilter } from "./AccountFilter";

export interface AccountSummaryProps {
  sessionContext: SessionContext;
  onSelectAccount?: (accountId: number) => void;
}

/** The month's totals. */
export function SummaryTotals({ report }: { report: AccountSummaryReport }) {
  return (
    <StatSummary
      stats={[
        { value: formatCount(report.accounts.length), label: gettext("Accounts") },
        { value: formatCount(report.users), label: gettext("Users") },
        { value: formatCount(report.totals.requests), label: gettext("Requests") },
        { value: formatCount(report.totals.totalTokens), label: gettext("Tokens") },
        { value: usageCells(report.totals)[2].text, label: gettext("Cost") },
      ]}
    />
  );
}

export function AccountSummary({ sessionContext, onSelectAccount }: AccountSummaryProps) {
  const monthId = useId();
  const [month, setMonth] = useState("");
  const [account, setAccount] = useState("");
  const filter = useDebounced(account.trim());
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [ACCOUNT_SUMMARY_QUERY_KEY, month, filter],
      queryFn: ({ signal }) => fetchAccountSummary(sessionContext, { month: month || null, account: filter }, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="account-summary-report">
      <div className={`row g-4 mb-6 ${NO_PRINT_CLASS}`}>
        <div className="col-md-3">
          <label className="form-label" htmlFor={monthId}>
            {gettext("Month")}
          </label>
          <input
            id={monthId}
            type="month"
            className="form-control"
            value={month || report?.month || ""}
            onChange={(event) => setMonth(event.target.value)}
          />
        </div>
        <AccountFilter sessionContext={sessionContext} value={account} onChange={setAccount} />
      </div>
      {query.isPending && <p className="text-muted">{gettext("Loading…")}</p>}
      {query.isError && (
        <div className="alert alert-danger" role="alert">
          {query.error.message}
        </div>
      )}
      {report && (
        <PrintableReport
          heading={gettext("Account summary")}
          printTitle={interpolate(gettext("Account summary, %(month)s"), { month: periodName(report, "month") })}
          details={
            <div className="smarter-report-muted">
              {periodName(report, "month")}
              {report.account &&
                ` · ${interpolate(gettext("Accounts whose company name contains “%(account)s”."), { account: report.account })}`}
              {report.scope === "own" && <div>{gettext("Only an account's administrators see its summary.")}</div>}
            </div>
          }
        >
          <SummaryTotals report={report} />
          <ReportTableView
            table={summaryTable(report, onSelectAccount)}
            fileName={tableCsvFileName("accounts", report, summaryTable(report))}
          />
        </PrintableReport>
      )}
    </div>
  );
}

export default AccountSummary;
