/**
 * GuardrailDetail React Component
 *
 * One guardrail's report: what it is, what it caught over a range of days (the last 30 at first) by day or week, as a
 * chart and a table, and by outcome, source, stage and severity; then its events (./EventsList), of any day. A
 * source's name filters the events by it. See smarter.apps.guardrail.reports.events in the Smarter backend.
 *
 * The events are outside the printed document: each excerpts a prompt.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - guardrailId (number): The guardrail's id.
 * - onBack (() => void, optional): Returns to the summary; without it, there is no Back button.
 *
 * Usage:
 * <GuardrailDetail sessionContext={sessionContext} guardrailId={12} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { formatWhen, PeriodTrend, PrintableReport, ReportTables, StatSummary } from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { GuardrailDetailQuery, GuardrailDetailReport } from "../contract.gen";
import { fetchGuardrailDetail, GUARDRAIL_REPORTS_QUERY_KEY } from "../lib/api";
import { actionNames, categoryNames, scopeNote, stageNames, statusName, strategyNames } from "../lib/labels";
import { breakdownTables, chartMetrics, datedPeriods, periodsTable, type EventSource } from "../lib/reports";

import { BackButton } from "./BackButton";
import { EventsList } from "./EventsList";
import { ReportControls } from "./ReportControls";
import { ReportStatus } from "./ReportStatus";

export interface GuardrailDetailProps {
  sessionContext: SessionContext;
  guardrailId: number;
  onBack?: () => void;
}

/** What the guardrail is: a list of terms and their values. */
function Attributes({ report }: { report: GuardrailDetailReport }) {
  const terms: { term: string; value: string }[] = [
    { term: gettext("Status"), value: statusName(report) },
    { term: gettext("Category"), value: categoryNames()[report.category] },
    { term: gettext("Strategy"), value: strategyNames()[report.strategy] },
    { term: gettext("Screens"), value: stageNames()[report.stage] },
    { term: gettext("Action"), value: actionNames()[report.action] },
    { term: gettext("Severity"), value: String(report.severity) },
    {
      term: gettext("Last triggered"),
      value: report.lastEventAt ? formatWhen(report.lastEventAt) : gettext("Never"),
    },
  ];
  return (
    <dl className="row fs-7 mb-0">
      {terms.map(({ term, value }) => (
        <div key={term} className="col-sm-6 col-lg-4 d-flex gap-2 mb-2">
          <dt className="text-muted fw-semibold">{term}</dt>
          <dd className="mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function GuardrailDetail({ sessionContext, guardrailId, onBack }: GuardrailDetailProps) {
  const [detailQuery, setDetailQuery] = useState<GuardrailDetailQuery>({ granularity: "day", start: null, end: null });
  const [source, setSource] = useState<EventSource | null>(null);
  const queryClient = useSmarterQueryClient();
  const { granularity, start, end } = detailQuery;
  const query = useQuery(
    {
      queryKey: [GUARDRAIL_REPORTS_QUERY_KEY, "detail", guardrailId, granularity, start, end],
      queryFn: ({ signal }) => fetchGuardrailDetail(sessionContext, guardrailId, detailQuery, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="guardrail-detail-report">
      {onBack && <BackButton onBack={onBack} />}
      <ReportStatus isPending={query.isPending} error={query.error} />
      {(report || start || end) && (
        <ReportControls query={detailQuery} onChange={setDetailQuery} earliest={report?.earliest} hasGranularity />
      )}
      {report && (
        <div className="smarter-reports mt-5">
          <PrintableReport
            heading={report.name}
            printTitle={`${report.name} — ${report.start} – ${report.end}`}
            details={
              <div className="smarter-report-muted">
                {report.description && <div>{report.description}</div>}
                <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
                {scopeNote(report.scope) && <div>{scopeNote(report.scope)}</div>}
              </div>
            }
          >
            <Attributes report={report} />
            <StatSummary
              stats={[
                { value: formatCount(report.totals.findings), label: gettext("Findings") },
                { value: formatCount(report.totals.blocked), label: gettext("Blocked") },
                { value: formatCount(report.totals.redacted), label: gettext("Redacted") },
                { value: formatCount(report.totals.monitored), label: gettext("Monitored") },
                { value: formatCount(report.totals.errors), label: gettext("Errors") },
                { value: formatCount(report.awaitingReview), label: gettext("Awaiting review") },
              ]}
            />
            <PeriodTrend periods={datedPeriods(report)} granularity={report.granularity} metrics={chartMetrics()} />
            {/* on a row of its own: beside its many rows, a short breakdown would be a tall, empty card. */}
            <ReportTables tables={[periodsTable(report)]} resourceName={`guardrail-${report.name}`} report={report} />
            <ReportTables
              tables={breakdownTables(report, setSource)}
              resourceName={`guardrail-${report.name}`}
              report={report}
            />
          </PrintableReport>
          <section className="smarter-reports" aria-label={gettext("Events")}>
            <h4 className="smarter-report-heading">{gettext("Events")}</h4>
            <EventsList
              sessionContext={sessionContext}
              guardrail={String(guardrailId)}
              source={source}
              onSelectSource={setSource}
            />
          </section>
        </div>
      )}
    </div>
  );
}

export default GuardrailDetail;
