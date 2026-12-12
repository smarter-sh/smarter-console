/**
 * UsersReport React Component
 *
 * The user list: every user that the signed-in user may see, banded by account. Each band is one account's users, by
 * username, with when each last signed in, whether they may sign in, and their lifetime usage (requests, tokens and
 * cost), then the account's subtotals; the report's totals close the table. The Account filter keeps the accounts
 * whose company name contains its text, and suggests them as the user types. A username opens the user's detail.
 *
 * Who appears is the backend's decision (smarter.apps.account.reports.users): a superuser sees every account, an
 * account's administrator their account, anyone else only themselves.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - onSelectUser ((userProfileId: number) => void): Opens a user's detail.
 * - initialAccount (string, optional): The Account filter's text at first.
 *
 * Usage:
 * <UsersReport sessionContext={sessionContext} onSelectUser={(id) => setUser(id)} />
 */
import {
  formatCount,
  gettext,
  interpolate,
  ngettext,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import {
  blankCell,
  NO_PRINT_CLASS,
  PrintableReport,
  StatSummary,
  tableCsv,
  type ReportCell,
  type ReportColumn,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { AccountUsersBand, AccountUsersReport } from "../contract.gen";
import { ACCOUNT_USERS_QUERY_KEY, fetchUsers } from "../lib/api";
import { bandColumns, bandName, bandTable, usageCells, usersCsvTable, usersFootingProblems } from "../lib/reports";
import { useDebounced } from "../lib/useDebounced";

import { AccountFilter } from "./AccountFilter";

export interface UsersReportProps {
  sessionContext: SessionContext;
  onSelectUser: (userProfileId: number) => void;
  initialAccount?: string;
}

/** The report's totals. */
export function UsersTotals({ report }: { report: AccountUsersReport }) {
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

/** The class of a column's cells: numbers align to the right. */
function alignment(column: ReportColumn): string | undefined {
  if (column.numeric) return "text-end";
  return undefined;
}

/** A row of cells after the first, aligned by their columns. */
function Cells({ cells, columns }: { cells: ReportCell[]; columns: ReportColumn[] }) {
  return (
    <>
      {cells.slice(1).map((cell, index) => (
        <td key={index} className={alignment(columns[index + 1])}>
          {cell.text}
        </td>
      ))}
    </>
  );
}

/** One account's band: its heading, its users, and its subtotals. */
function Band({ band, onSelectUser }: { band: AccountUsersBand; onSelectUser: (userProfileId: number) => void }) {
  const table = bandTable(band);
  const columns = table.columns;
  const heading = interpolate(ngettext("%(count)s user", "%(count)s users", band.users.length), {
    count: band.users.length,
  });
  return (
    <tbody className="smarter-account-band">
      <tr className="bg-light">
        <th scope="rowgroup" colSpan={columns.length} className="fw-bold fs-6 ps-3">
          {bandName(band)}
          <span className="text-muted fw-normal ms-3">{band.accountNumber}</span>
          <span className="text-muted fw-normal ms-3">{heading}</span>
          {!band.isActive && <span className="badge badge-light-warning ms-3">{gettext("Inactive account")}</span>}
        </th>
      </tr>
      {band.users.map((user, index) => (
        <tr key={user.userProfileId}>
          <th scope="row" className="fw-normal ps-6">
            <button type="button" className="btn btn-link p-0 fs-7" onClick={() => onSelectUser(user.userProfileId)}>
              {user.username}
            </button>
            {user.isAccountAdmin && <span className="badge badge-light-primary ms-2">{gettext("Administrator")}</span>}
          </th>
          <Cells cells={table.rows[index]} columns={columns} />
        </tr>
      ))}
      <tr className="fw-bold">
        <th scope="row" className="ps-6">
          {interpolate(gettext("Subtotal, %(account)s"), { account: bandName(band) })}
        </th>
        <Cells cells={table.totals ?? []} columns={columns} />
      </tr>
    </tbody>
  );
}

/** Some blank cells. */
function blankCells(count: number): ReportCell[] {
  return Array.from({ length: count }, () => blankCell());
}

/** The banded table: one band per account, and the report's totals. */
function BandedTable({
  report,
  onSelectUser,
}: {
  report: AccountUsersReport;
  onSelectUser: (userProfileId: number) => void;
}) {
  const columns = bandColumns();
  const totals: ReportCell[] = [
    { text: gettext("Total"), csv: "total" },
    ...blankCells(3),
    ...usageCells(report.totals),
  ];
  const problems = usersFootingProblems(report);
  const csv = `data:text/csv;charset=utf-8,${encodeURIComponent(tableCsv(usersCsvTable(report)))}`;
  return (
    <section className="smarter-report-card">
      <div className="smarter-report-card-header">
        <h4 className="smarter-report-heading">{gettext("Users by account")}</h4>
        <a
          className={`btn btn-sm btn-light border ${NO_PRINT_CLASS}`}
          href={csv}
          download="users-by-account.csv"
          aria-label={gettext("Download the users as CSV")}
        >
          <i className="ki-outline ki-file-down fs-5" aria-hidden="true" />
          {gettext("Download CSV")}
        </a>
      </div>
      {report.accounts.length === 0 ? (
        <p className="smarter-report-muted smarter-report-card-empty">{gettext("No users match.")}</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 mb-0 smarter-report-table">
            <thead>
              <tr className="text-muted fw-semibold">
                {columns.map((column) => (
                  <th key={column.csvHeader} scope="col" className={alignment(column)}>
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            {report.accounts.map((band) => (
              <Band key={band.accountId} band={band} onSelectUser={onSelectUser} />
            ))}
            <tfoot>
              <tr className="fw-bold">
                <th scope="row">{gettext("Total")}</th>
                <Cells cells={totals} columns={columns} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {problems.length > 0 && (
        <div className="alert alert-warning py-2 px-4 mb-0 fs-7" role="alert">
          <strong>{gettext("This table doesn't foot.")}</strong>
          <ul className="mb-0 ps-5">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function UsersReport({ sessionContext, onSelectUser, initialAccount = "" }: UsersReportProps) {
  const [account, setAccount] = useState(initialAccount);
  const filter = useDebounced(account.trim());
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [ACCOUNT_USERS_QUERY_KEY, filter],
      queryFn: ({ signal }) => fetchUsers(sessionContext, filter, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="account-users-report">
      <div className="row g-4 mb-6">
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
          heading={gettext("Users by account")}
          printTitle={
            report.account ? `${gettext("Users by account")} — ${report.account}` : gettext("Users by account")
          }
          details={
            <div className="smarter-report-muted">
              {report.account
                ? interpolate(gettext("Accounts whose company name contains “%(account)s”."), {
                    account: report.account,
                  })
                : gettext("Every account that you may see.")}
              {report.scope === "own" && <div>{gettext("Yourself only.")}</div>}
            </div>
          }
        >
          <UsersTotals report={report} />
          <BandedTable report={report} onSelectUser={onSelectUser} />
        </PrintableReport>
      )}
    </div>
  );
}

export default UsersReport;
