/**
 * ExperimentReport React Component
 *
 * An LLMClient's A/B test tab: how each variant of one of its experiments compares with the control, over a range of
 * days (every day at first), which variant won, and the change to the manifest that would promote it, with a button
 * that downloads the experiment's CSV. An LLMClient that ran several experiments has a list to choose one. See
 * smarter.apps.frontoffice.llmclient.experiment_report in the Smarter backend.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - llmclientId (number): The LLMClient's id.
 *
 * Usage:
 * <ExperimentReport sessionContext={sessionContext} llmclientId={7} />
 */
import {
  CodeBlock,
  gettext,
  highlightYaml,
  interpolate,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import { NO_PRINT_CLASS, PrintableReport, RangeControls, ReportStatus, ReportTables } from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import type { ExperimentReport as ExperimentReportData, ExperimentReportQuery } from "../contract.gen";
import { csvUrl, EXPERIMENT_REPORT_QUERY_KEY, fetchExperimentReport } from "../lib/api";
import { formatPValue, modeName } from "../lib/labels";
import { variantTables } from "../lib/reports";

export interface ExperimentReportProps {
  sessionContext: SessionContext;
  llmclientId: number;
}

/** The report's range, as words. */
function rangeText(report: ExperimentReportData): string {
  if (report.start && report.end) {
    return interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end });
  }
  if (report.start) return interpolate(gettext("From %(start)s"), { start: report.start });
  if (report.end) return interpolate(gettext("Until %(end)s"), { end: report.end });
  return gettext("Every day");
}

/** What the experiment is, and whether the LLMClient still runs it. */
function modeText(report: ExperimentReportData): string {
  if (!report.mode) return "";
  const mode = modeName(report.mode);
  if (report.running) return interpolate(gettext("%(mode)s test, running"), { mode });
  return interpolate(gettext("%(mode)s test, no longer running"), { mode });
}

/** How much a variant needs before it gets a verdict. */
function minimumText(report: ExperimentReportData): string {
  const minimum = String(report.minimum);
  if (report.mode === "sideBySide") {
    return interpolate(
      gettext("A variant gets a verdict once it has %(minimum)s pairs in which one answer alone was picked."),
      { minimum },
    );
  }
  return interpolate(gettext("A variant gets a verdict once it and the control each have %(minimum)s votes."), {
    minimum,
  });
}

/** The winner, how sure the report is, and how to promote it. */
function Winner({ report }: { report: ExperimentReportData }) {
  if (!report.winner) {
    return <p>{gettext("No variant has done significantly better than the control yet.")}</p>;
  }
  const winnerRow = report.variants.find((row) => row.variant === report.winner);
  const pValue = winnerRow?.pValue ?? null;
  return (
    <section aria-label={gettext("Winner")}>
      <p>
        {interpolate(gettext("Variant %(variant)s did better than the control (p = %(p)s)."), {
          variant: report.winner,
          p: pValue === null ? "—" : formatPValue(pValue),
        })}
      </p>
      {report.promotion && (
        <>
          <p>
            {gettext(
              "Smarter never promotes a winner by itself. To make it the LLMClient's own, change these settings in its manifest, remove spec.config.experiment, and apply it.",
            )}
          </p>
          <CodeBlock lines={highlightYaml(report.promotion)} label={gettext("The winner's settings")} />
        </>
      )}
    </section>
  );
}

export function ExperimentReport({ sessionContext, llmclientId }: ExperimentReportProps) {
  const [query, setQuery] = useState<ExperimentReportQuery>({ experiment: null, start: null, end: null });
  const experimentId = useId();
  const queryClient = useSmarterQueryClient();
  const result = useQuery(
    {
      queryKey: [EXPERIMENT_REPORT_QUERY_KEY, "report", llmclientId, query.experiment, query.start, query.end],
      queryFn: ({ signal }) => fetchExperimentReport(sessionContext, llmclientId, query, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = result.data;
  if (report && !report.experiment) {
    return (
      <div id="experiment-report">
        <p className="mt-5">
          {gettext(
            "This LLMClient has never run an A/B test. Add spec.config.experiment to its manifest to start one.",
          )}
        </p>
      </div>
    );
  }
  // the shared tables name their CSV files after a range, which may have no end here.
  const tableRange = { start: report?.start ?? "", end: report?.end ?? "" };
  return (
    <div id="experiment-report">
      <ReportStatus isPending={result.isPending} error={result.error} />
      {report && report.experiments.length > 1 && (
        <div className={`mb-5 ${NO_PRINT_CLASS}`}>
          <label className="form-label" htmlFor={experimentId}>
            {gettext("Experiment")}
          </label>
          <select
            id={experimentId}
            className="form-select form-select-sm w-auto"
            value={report.experiment ?? ""}
            onChange={(event) => setQuery({ ...query, experiment: event.target.value })}
          >
            {report.experiments.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}
      <RangeControls query={query} onChange={setQuery} />
      {report && report.experiment && (
        <div className="smarter-reports mt-5">
          <div className={`d-flex justify-content-end ${NO_PRINT_CLASS}`}>
            <a className="btn btn-sm btn-light" href={csvUrl(llmclientId, query)} download>
              {gettext("Download the experiment as CSV")}
            </a>
          </div>
          <PrintableReport
            heading={report.experiment}
            printTitle={`${report.experiment} — ${rangeText(report)}`}
            details={
              <div className="smarter-report-muted">
                <div>{modeText(report)}</div>
                <div>{rangeText(report)}</div>
                <div>{minimumText(report)}</div>
              </div>
            }
          >
            <Winner report={report} />
            <ReportTables
              tables={variantTables(report)}
              resourceName={`experiment-${report.experiment}`}
              report={tableRange}
            />
          </PrintableReport>
        </div>
      )}
    </div>
  );
}

export default ExperimentReport;
