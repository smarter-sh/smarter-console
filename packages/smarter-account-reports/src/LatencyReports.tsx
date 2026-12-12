/**
 * LatencyReports React Component
 *
 * The Latency report: how long requests to Smarter took over a range of days, the last 30 at first. It shows the
 * typical request, the median, and the slow end, the 95th and 99th percentiles, by period, resource, and model or
 * command, and the slowest requests. Prompts, which wait for an LLM, and every other command are separate reports. See
 * smarter.apps.account.reports.latency in the Smarter backend. The console's Reports page renders it for its Latency
 * subject.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 *
 * Usage:
 * <LatencyReports sessionContext={sessionContext} />
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  datedPeriods,
  durationCell,
  NO_PRINT_CLASS,
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  StatSummary,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { JournalOff } from "./components/JournalOff";
import type { LatencyReport } from "./contract.gen";
import { fetchLatency, LATENCY_QUERY_KEY } from "./lib/api";
import {
  latencyCommandsTable,
  latencyKindNames,
  latencyMetrics,
  latencyModelsTable,
  latencyPeriodsTable,
  latencyResourcesTable,
  slowestTable,
  type LatencyKind,
} from "./lib/latency";
import { progressEarliestNote } from "./lib/progress";

export interface LatencyReportsProps {
  sessionContext: SessionContext;
}

/** The report's query: the range, its periods, and which requests. */
interface LatencyChoice {
  kind: LatencyKind;
  granularity: "day" | "week" | "month";
  start: string | null;
  end: string | null;
}

/** The query at first: the prompts of the last 30 days, by day. */
const FIRST_QUERY: LatencyChoice = { kind: "prompts", granularity: "day", start: null, end: null };

/** What the reader of the report needs to know: its range, and what its words mean. */
function Notes({ report }: { report: LatencyReport }) {
  return (
    <div className="smarter-report-muted">
      <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
      <div>
        {gettext(
          "Half of the requests took the median or less, and 95% took the 95th percentile or less. Times are measured " +
            "on the server, and those of failed requests aren't in the percentiles.",
        )}
      </div>
      {report.totals.untimed > 0 && (
        <div>{gettext("Untimed requests are from before Smarter recorded how long each one took.")}</div>
      )}
      {report.scope === "own" && <div>{gettext("You see only your own requests.")}</div>}
    </div>
  );
}

/** The menu of which requests to report on. */
function KindChoice({ value, onChange }: { value: LatencyKind; onChange: (value: LatencyKind) => void }) {
  const id = useId();
  const names = latencyKindNames();
  return (
    <div className={`smarter-report-control smarter-report-control-inline ${NO_PRINT_CLASS}`}>
      <label htmlFor={id}>{gettext("Show")}</label>
      <select
        id={id}
        className="form-select form-select-sm w-auto"
        value={value}
        onChange={(event) => onChange(event.target.value as LatencyKind)}
      >
        <option value="prompts">{names.prompts}</option>
        <option value="commands">{names.commands}</option>
      </select>
    </div>
  );
}

/** The report's figures, chart and tables. */
function Latency({ report }: { report: LatencyReport }) {
  const { totals } = report;
  const heading = report.kind === "prompts" ? gettext("Latency of prompts") : gettext("Latency of commands");
  const breakdown = report.kind === "prompts" ? latencyModelsTable(report) : latencyCommandsTable(report);
  const resourceName = `latency-${report.kind}`;
  // each on a row of its own: they have many columns.
  const tables = [slowestTable(report), breakdown, latencyResourcesTable(report)];
  return (
    <PrintableReport
      heading={heading}
      printTitle={`${heading} — ${report.start} – ${report.end}`}
      details={<Notes report={report} />}
    >
      <StatSummary
        stats={[
          { value: durationCell(totals.medianMs).text, label: gettext("Median") },
          { value: durationCell(totals.p95Ms).text, label: gettext("95th percentile") },
          { value: durationCell(totals.p99Ms).text, label: gettext("99th percentile") },
          { value: formatCount(totals.requests), label: gettext("Requests") },
          { value: formatCount(totals.errors), label: gettext("Errors") },
          { value: formatCount(totals.untimed), label: gettext("Untimed") },
        ]}
      />
      <PeriodTrend
        periods={datedPeriods(report.periods, report.granularity)}
        granularity={report.granularity}
        metrics={latencyMetrics()}
      />
      {tables.map((table) => (
        <ReportTables key={table.csvName} tables={[table]} resourceName={resourceName} report={report} />
      ))}
      <ReportTables tables={[latencyPeriodsTable(report)]} resourceName={resourceName} report={report} />
    </PrintableReport>
  );
}

export function LatencyReports({ sessionContext }: LatencyReportsProps) {
  const [choice, setChoice] = useState<LatencyChoice>(FIRST_QUERY);
  const { kind, granularity, start, end } = choice;
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [LATENCY_QUERY_KEY, kind, granularity, start, end],
      queryFn: ({ signal }) => fetchLatency(sessionContext, choice, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data;
  return (
    <div id="latency-report" className="smarter-reports">
      <KindChoice value={kind} onChange={(value) => setChoice({ ...choice, kind: value })} />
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
      {report && <Latency report={report} />}
    </div>
  );
}

export default LatencyReports;
