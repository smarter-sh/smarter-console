/**
 * GuardrailSummary React Component
 *
 * What every guardrail that the user may read caught over a range of days, the last 30 at first: one row per
 * guardrail, those that never triggered too, with its findings, how many were blocked, redacted or only monitored, its
 * errors, how many of its events await review, and when it last triggered. A deleted guardrail keeps its row. See
 * smarter.apps.backoffice.guardrail.reports.events in the Smarter backend.
 *
 * The counts are findings, not prompts: nothing is recorded of a prompt that passes, so there is no rate.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - onChoose ((choice: string) => void): Opens a guardrail, or the events: see lib/choices.
 *
 * Usage:
 * <GuardrailSummary sessionContext={sessionContext} onChoose={setChoice} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  NO_PRINT_CLASS,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTableView,
  StatSummary,
  tableCsvFileName,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { GuardrailSummaryQuery } from "../contract.gen";
import { fetchGuardrailSummary, GUARDRAIL_REPORTS_QUERY_KEY } from "../lib/api";
import { AWAITING_CHOICE, EVENTS_CHOICE } from "../lib/choices";
import { earliestNote, scopeNote } from "../lib/labels";
import { summaryTable } from "../lib/reports";

export interface GuardrailSummaryProps {
  sessionContext: SessionContext;
  onChoose: (choice: string) => void;
}

export function GuardrailSummary({ sessionContext, onChoose }: GuardrailSummaryProps) {
  const [range, setRange] = useState<GuardrailSummaryQuery>({ start: null, end: null });
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [GUARDRAIL_REPORTS_QUERY_KEY, "summary", range.start, range.end],
      queryFn: ({ signal }) => fetchGuardrailSummary(sessionContext, range, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  const days = report && interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end });
  const table = report && summaryTable(report, onChoose);
  return (
    <div id="guardrail-summary-report" className="smarter-reports">
      <RangeControls
        query={range}
        onChange={setRange}
        earliest={report?.earliest}
        note={report && earliestNote(report.earliest)}
      />
      <div className={`d-flex flex-wrap gap-3 ${NO_PRINT_CLASS}`}>
        <button type="button" className="btn btn-sm btn-light-primary" onClick={() => onChoose(AWAITING_CHOICE)}>
          {gettext("Events awaiting review")}
        </button>
        <button type="button" className="btn btn-sm btn-light border" onClick={() => onChoose(EVENTS_CHOICE)}>
          {gettext("All events")}
        </button>
      </div>
      <ReportStatus isPending={query.isPending} error={query.error} />
      {report && table && (
        <PrintableReport
          heading={gettext("Guardrail summary")}
          printTitle={interpolate(gettext("Guardrail summary, %(range)s"), { range: days })}
          details={
            <div className="smarter-report-muted">
              <div>{days}</div>
              <div>
                {gettext("These count what guardrails found, not prompts: one prompt may have several findings.")}
              </div>
              <div>{gettext("Events that await review are counted whatever their day.")}</div>
              {scopeNote(report.scope) && <div>{scopeNote(report.scope)}</div>}
            </div>
          }
        >
          <StatSummary
            stats={[
              { value: formatCount(report.guardrails.length), label: gettext("Guardrails") },
              { value: formatCount(report.totals.findings), label: gettext("Findings") },
              { value: formatCount(report.totals.blocked), label: gettext("Blocked") },
              { value: formatCount(report.totals.errors), label: gettext("Errors") },
              { value: formatCount(report.awaitingReview), label: gettext("Awaiting review") },
            ]}
          />
          <ReportTableView table={table} fileName={tableCsvFileName("guardrails", report, table)} />
        </PrintableReport>
      )}
    </div>
  );
}

export default GuardrailSummary;
