/**
 * InterviewReport React Component
 *
 * One Interview's report, in its Reports tab: what its runs add up to over a range of days (every day at first), each
 * step's answers, what the mode adds (a quiz's scores, an order's items and total, a triage's outcomes, a checklist's
 * failed checks), the LLMClients that ran it, and its runs (./RunsList), with a button that downloads their CSV. See
 * smarter.apps.frontoffice.interview.reports in the Smarter backend.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - interviewId (number): The Interview's id.
 *
 * Usage:
 * <InterviewReport sessionContext={sessionContext} interviewId={12} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  NO_PRINT_CLASS,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  StatSummary,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { InterviewReport as InterviewReportData, InterviewReportQuery } from "../contract.gen";
import { csvUrl, fetchInterviewReport, INTERVIEW_REPORTS_QUERY_KEY } from "../lib/api";
import { formatMoney, formatPercent, scopeNote } from "../lib/labels";
import { modeTables, stepTables } from "../lib/reports";

import { RunsList } from "./RunsList";

export interface InterviewReportProps {
  sessionContext: SessionContext;
  interviewId: number;
}

/** The report's numbers: its runs, then what its mode adds. */
function stats(report: InterviewReportData): { value: string; label: string }[] {
  const items = [
    { value: formatCount(report.runs.started), label: gettext("Started") },
    { value: formatCount(report.runs.finished), label: gettext("Finished") },
    { value: formatCount(report.runs.inProgress), label: gettext("In progress") },
  ];
  if (report.runs.timedOut > 0) items.push({ value: formatCount(report.runs.timedOut), label: gettext("Timed out") });
  if (report.runs.submitted > 0) items.push({ value: formatCount(report.runs.submitted), label: gettext("Submitted") });
  if (report.runs.rejected > 0) {
    items.push({ value: formatCount(report.runs.rejected), label: gettext("Refused by the submit tool") });
  }
  if (report.quiz) {
    if (report.quiz.averagePercent !== null && report.quiz.averagePercent !== undefined) {
      items.push({ value: formatPercent(report.quiz.averagePercent), label: gettext("Average score") });
    }
    items.push({ value: formatCount(report.quiz.passed), label: gettext("Passed") });
    items.push({ value: formatCount(report.quiz.failed), label: gettext("Failed") });
  }
  if (report.order) {
    items.push({ value: formatCount(report.order.orders), label: gettext("Orders") });
    items.push({ value: formatMoney(report.order.total, report.order.currency), label: gettext("Ordered") });
  }
  return items;
}

/** The report's range, as words. */
function rangeText(report: InterviewReportData): string {
  if (report.start && report.end) {
    return interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end });
  }
  if (report.start) return interpolate(gettext("From %(start)s"), { start: report.start });
  if (report.end) return interpolate(gettext("Until %(end)s"), { end: report.end });
  return gettext("Every run");
}

export function InterviewReport({ sessionContext, interviewId }: InterviewReportProps) {
  const [range, setRange] = useState<InterviewReportQuery>({ start: null, end: null });
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [INTERVIEW_REPORTS_QUERY_KEY, "report", interviewId, range.start, range.end],
      queryFn: ({ signal }) => fetchInterviewReport(sessionContext, interviewId, range, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  // the shared tables name their CSV files after a range, which may have no end here.
  const tableRange = { start: report?.start ?? "", end: report?.end ?? "" };
  return (
    <div id="interview-report">
      <ReportStatus isPending={query.isPending} error={query.error} />
      <RangeControls query={range} onChange={setRange} />
      {report && (
        <div className="smarter-reports mt-5">
          <div className={`d-flex justify-content-end ${NO_PRINT_CLASS}`}>
            <a className="btn btn-sm btn-light" href={csvUrl(interviewId, range)} download>
              {gettext("Download the runs as CSV")}
            </a>
          </div>
          <PrintableReport
            heading={report.name}
            printTitle={`${report.name} — ${rangeText(report)}`}
            details={
              <div className="smarter-report-muted">
                <div>{rangeText(report)}</div>
                {scopeNote(report.scope) && <div>{scopeNote(report.scope)}</div>}
              </div>
            }
          >
            <StatSummary stats={stats(report)} />
            <ReportTables tables={modeTables(report)} resourceName={`interview-${report.name}`} report={tableRange} />
            <ReportTables tables={stepTables(report)} resourceName={`interview-${report.name}`} report={tableRange} />
          </PrintableReport>
          <RunsList
            sessionContext={sessionContext}
            interviewId={interviewId}
            query={range}
            currency={report.order?.currency ?? null}
          />
        </div>
      )}
    </div>
  );
}

export default InterviewReport;
