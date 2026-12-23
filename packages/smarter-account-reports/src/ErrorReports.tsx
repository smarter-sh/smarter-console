/**
 * ErrorReports React Component
 *
 * The Errors report: the requests to Smarter that failed over a range of days, the last 30 at first, and the share of
 * all requests that they are. It counts them by reason (sign-in, limits, rejected, server), period, command, user, and
 * for a superuser by account, and lists them one by one. See smarter.apps.core.account.reports.errors in the Smarter
 * backend. The console's Reports page renders it for its Errors subject.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - onSelectUser (function, optional): Opens a user's detail.
 *
 * Usage:
 * <ErrorReports sessionContext={sessionContext} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  percentCell,
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  StatSummary,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ChoiceMenu } from "./components/ChoiceMenu";
import { FailedRequests } from "./components/FailedRequests";
import { JournalOff } from "./components/JournalOff";
import type { ErrorsReport } from "./contract.gen";
import { ERRORS_QUERY_KEY, fetchErrors } from "./lib/api";
import {
  errorAccountsTable,
  errorCommandsTable,
  errorGroupNames,
  errorMetrics,
  errorPeriods,
  errorPeriodsTable,
  errorRate,
  errorsKinds,
  errorUsersTable,
  type ErrorsKind,
  type SelectUser,
} from "./lib/errors";
import { progressEarliestNote } from "./lib/progress";

export interface ErrorReportsProps {
  sessionContext: SessionContext;
  onSelectUser?: SelectUser;
}

/** The report's query: the range, its periods, and which requests. */
interface ErrorsChoice {
  kind: ErrorsKind;
  granularity: "day" | "week" | "month";
  start: string | null;
  end: string | null;
}

/** The query at first: every request of the last 30 days, by day. */
const FIRST_QUERY: ErrorsChoice = { kind: "all", granularity: "day", start: null, end: null };

/** The report's name, by the requests that it covers. */
function errorsHeading(kind: ErrorsKind): string {
  if (kind === "prompts") return gettext("Errors of prompts");
  if (kind === "commands") return gettext("Errors of commands");
  return gettext("Errors");
}

/** What the reader of the report needs to know: its range, and what its words mean. */
function Notes({ report }: { report: ErrorsReport }) {
  return (
    <div className="smarter-report-muted">
      <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
      <div>
        {gettext(
          "Sign-in: not signed in, or not allowed (401, 403). Limits: a spent budget, or too many requests (402, 429). " +
            "Rejected: a mistake in the request (any other 4xx). Server: Smarter or an LLM provider failed (5xx).",
        )}
      </div>
      <div>{gettext("Background tasks and emails that failed aren't requests, and aren't counted.")}</div>
      {report.scope === "own" && <div>{gettext("You see only your own requests.")}</div>}
    </div>
  );
}

/** The report's figures, chart and tables. */
function Errors({ report, sessionContext, onSelectUser }: ErrorReportsProps & { report: ErrorsReport }) {
  const { scope, totals } = report;
  const heading = errorsHeading(report.kind);
  const names = errorGroupNames();
  const tables = [errorCommandsTable(report)];
  // a user who sees only their own requests is the only row.
  if (scope !== "own") tables.push(errorUsersTable(report, onSelectUser));
  if (scope === "all") tables.push(errorAccountsTable(report));
  return (
    <PrintableReport
      heading={heading}
      printTitle={`${heading} — ${report.start} – ${report.end}`}
      details={<Notes report={report} />}
    >
      <StatSummary
        stats={[
          { value: formatCount(totals.errors), label: gettext("Errors") },
          { value: percentCell(errorRate(totals)).text, label: gettext("Error rate") },
          { value: formatCount(totals.signIn), label: names.sign_in },
          { value: formatCount(totals.limits), label: names.limits },
          { value: formatCount(totals.rejected), label: names.rejected },
          { value: formatCount(totals.server), label: names.server },
        ]}
      />
      <PeriodTrend periods={errorPeriods(report)} granularity={report.granularity} metrics={errorMetrics()} />
      {tables.map((table) => (
        // each on a row of its own: they have many columns.
        <ReportTables key={table.csvName} tables={[table]} resourceName="errors" report={report} />
      ))}
      <FailedRequests sessionContext={sessionContext} report={report} onSelectUser={onSelectUser} />
      <ReportTables tables={[errorPeriodsTable(report)]} resourceName="errors" report={report} />
    </PrintableReport>
  );
}

export function ErrorReports({ sessionContext, onSelectUser }: ErrorReportsProps) {
  const [choice, setChoice] = useState<ErrorsChoice>(FIRST_QUERY);
  const { kind, granularity, start, end } = choice;
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [ERRORS_QUERY_KEY, kind, granularity, start, end],
      queryFn: ({ signal }) => fetchErrors(sessionContext, choice, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="errors-report" className="smarter-reports">
      <ChoiceMenu value={kind} options={errorsKinds()} onChange={(value) => setChoice({ ...choice, kind: value })} />
      <RangeControls
        query={choice}
        onChange={setChoice}
        earliest={report?.earliest}
        note={report && progressEarliestNote(report.earliest)}
        hasGranularity
        hasMonths
      />
      <ReportStatus isPending={query.isPending} error={query.error} />
      {report && !report.journalEnabled && (
        <JournalOff
          message={gettext("The journal is off, so requests aren't being recorded. Nothing new is counted here.")}
        />
      )}
      {report && <Errors report={report} sessionContext={sessionContext} onSelectUser={onSelectUser} />}
    </div>
  );
}

export default ErrorReports;
