/**
 * UsageReports React Component
 *
 * A resource's Reports tab, e.g. a Proxy's or a Provider's: a menu of reports of its usage, each with its parameters,
 * which runs as a document that the user prints, or whose tables they download as CSV. The tab that uses it gives
 * the reports, the api that answers them, and what each report shows (renderBody), built from ./charts and ./tables.
 *
 * 1. The menu: the tab's reports. A report that the user may not run is disabled, with the reason; one that isn't
 *    offered to them (isOffered) isn't listed. Until the range's report has loaded, every report is enabled.
 * 2. The chosen report's parameters: its range, by default the current billing period (this calendar month, in
 *    UTC), and, as the report takes them, its granularity, the metric that it ranks by, and filters by user and by
 *    API key. The filters offer the users and keys of the range.
 * 3. Run report: the report, as a document with its title, its resource, range and filters, when it was generated,
 *    and its body. Print prints the document alone.
 *
 * Who sees what is the backend's decision: the report's scope says whether the user sees their own usage only, in
 * which case there is no user filter.
 *
 * Props: see UsageReportsProps.
 *
 * Usage:
 * <UsageReports queryKey={["smarter-proxy-usage", proxy.id]} fetchReport={...} reports={REPORTS} ... />
 */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useRef, useState, type ReactNode } from "react";

import { SkeletonChart } from "../components/Skeleton";
import { gettext, interpolate } from "../lib/i18n";
import { useSmarterQueryClient } from "../lib/query";

import { CHART_HEIGHT } from "./charts";
import { GRANULARITIES, type Granularity, type MetricOption } from "./format";
import { NO_PRINT_CLASS, printElement } from "./print";
import {
  currentBillingPeriod,
  describeFilters,
  filterOptions,
  findReport,
  reportQuery,
  type ReportDefinition,
  type ReportParameters,
  type UsageQuery,
  type UsageReportBase,
  type UsageScope,
} from "./reports";
import "./styles.css";

/** What a report's body is drawn from: which report ran, its answer, and the metric that it ranks by. */
export interface ReportBodyContext<K extends string, M extends string, R extends UsageReportBase> {
  kind: K;
  report: R;
  rankBy: M;
}

export interface UsageReportsProps<D extends ReportDefinition, M extends string, R extends UsageReportBase> {
  /** The first keys of the tab's queries in the console's cache, e.g. ["smarter-proxy-usage", proxy.id]. */
  queryKey: readonly unknown[];
  /** Fetches a report of the query; it throws the server's message when it fails. */
  fetchReport: (query: UsageQuery, signal?: AbortSignal) => Promise<R>;
  /** The reports, in the menu's order: their definitions, which may add what the tab's own callbacks need. */
  reports: D[];
  /** The metrics that the Top 10 ranks by, the first of them by default. */
  rankingMetrics: MetricOption<M>[];
  /** Why a user of a scope may not run a report, or null if they may. */
  whyNot: (definition: D, scope: UsageScope) => string | null;
  /** Whether the menu lists a report, given the range's report, or null until it loads. By default, every one is. */
  isOffered?: (definition: D, report: R | null) => boolean;
  /** The name of a report's resource, e.g. the Proxy's, for the printed title and the CSV files' names. */
  resourceName: (report: R) => string;
  /** The report's resource and range, e.g. "Proxy openai · 2026-12-01 to 2026-12-31 (UTC)". */
  subject: (report: R, range: string) => string;
  /** What the document says when the user sees their own usage only, e.g. "Your own requests only." */
  ownScopeNote: string;
  /** The report's body: its totals, charts and tables. */
  renderBody: (context: ReportBodyContext<D["kind"], M, R>) => ReactNode;
}

/** A report that has run: which, its query, and the metric that it ranks by. */
interface SubmittedReport<K, M> {
  kind: K;
  query: UsageQuery;
  rankBy: M;
}

interface ReportMenuProps<D extends ReportDefinition> {
  reports: D[];
  /** Why the user may not run a report, or null. */
  reasonNot: (definition: D) => string | null;
  onChoose: (kind: D["kind"]) => void;
}

/** The menu of reports. */
function ReportMenu<D extends ReportDefinition>({ reports, reasonNot, onChoose }: ReportMenuProps<D>) {
  return (
    <div className="smarter-report-menu">
      {reports.map((definition) => {
        const reason = reasonNot(definition);
        return (
          <button
            key={definition.kind}
            type="button"
            className="smarter-report-choice"
            onClick={() => onChoose(definition.kind)}
            disabled={reason !== null}
          >
            <span className="smarter-report-choice-name">{definition.name}</span>
            <span className="smarter-report-muted">{reason ?? definition.description}</span>
          </button>
        );
      })}
    </div>
  );
}

interface ParametersFormProps<M extends string> {
  definition: ReportDefinition;
  parameters: ReportParameters<M>;
  /** The report of the range without filters: its default range, and the filters' choices. */
  rangeReport: UsageReportBase | null;
  rankingMetrics: MetricOption<M>[];
  onChange: (parameters: ReportParameters<M>) => void;
  onRun: () => void;
}

/** A report's parameters, and the button that runs it. */
function ParametersForm<M extends string>(props: ParametersFormProps<M>) {
  const { definition, parameters, rangeReport, rankingMetrics, onChange, onRun } = props;
  const ids = { granularity: useId(), rankBy: useId(), start: useId(), end: useId(), user: useId(), apiKey: useId() };
  const { users, apiKeys } = filterOptions(rangeReport, parameters);
  const showsUser = definition.takesUser && rangeReport !== null && rangeReport.scope !== "own";

  return (
    <form
      className="smarter-report-controls"
      aria-label={interpolate(gettext("Parameters of %(report)s"), { report: definition.name })}
      onSubmit={(event) => {
        event.preventDefault();
        onRun();
      }}
    >
      {definition.takesGranularity && (
        <div className="smarter-report-control">
          <label htmlFor={ids.granularity}>{gettext("Granularity")}</label>
          <select
            id={ids.granularity}
            className="form-select form-select-sm"
            value={parameters.granularity}
            onChange={(event) => onChange({ ...parameters, granularity: event.target.value as Granularity })}
          >
            {GRANULARITIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {definition.takesRanking && (
        <div className="smarter-report-control">
          <label htmlFor={ids.rankBy}>{gettext("Rank by")}</label>
          <select
            id={ids.rankBy}
            className="form-select form-select-sm"
            value={parameters.rankBy}
            onChange={(event) => onChange({ ...parameters, rankBy: event.target.value as M })}
          >
            {rankingMetrics.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="smarter-report-control">
        <label htmlFor={ids.start}>{gettext("From")}</label>
        <input
          id={ids.start}
          type="date"
          className="form-control form-control-sm"
          value={parameters.start ?? rangeReport?.start ?? ""}
          onChange={(event) => onChange({ ...parameters, start: event.target.value || null })}
        />
      </div>
      <div className="smarter-report-control">
        <label htmlFor={ids.end}>{gettext("To")}</label>
        <input
          id={ids.end}
          type="date"
          className="form-control form-control-sm"
          value={parameters.end ?? rangeReport?.end ?? ""}
          onChange={(event) => onChange({ ...parameters, end: event.target.value || null })}
        />
      </div>
      {showsUser && (
        <div className="smarter-report-control">
          <label htmlFor={ids.user}>{gettext("User")}</label>
          <select
            id={ids.user}
            className="form-select form-select-sm"
            value={parameters.user === null ? "" : String(parameters.user)}
            onChange={(event) => {
              const user = event.target.value ? Number(event.target.value) : null;
              onChange({ ...parameters, user });
            }}
          >
            <option value="">{gettext("All users")}</option>
            {users.map((option) => (
              <option key={option.value} value={String(option.value)}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {definition.takesApiKey && (
        <div className="smarter-report-control">
          <label htmlFor={ids.apiKey}>{gettext("API key")}</label>
          <select
            id={ids.apiKey}
            className="form-select form-select-sm"
            value={parameters.apiKey ?? ""}
            onChange={(event) => onChange({ ...parameters, apiKey: event.target.value || null })}
          >
            <option value="">{gettext("All API keys")}</option>
            {apiKeys.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="smarter-report-control-inline">
        <button type="submit" className="btn btn-sm btn-primary">
          {gettext("Run report")}
        </button>
      </div>
    </form>
  );
}

interface ReportDocumentProps {
  definition: ReportDefinition;
  report: UsageReportBase;
  resourceName: string;
  subject: string;
  ownScopeNote: string;
  /** When the report was fetched, in milliseconds since the epoch. */
  generatedAt: number;
  children: ReactNode;
}

/** A report, as a document: its title, parameters, and body, which Print prints alone. */
function ReportDocument(props: ReportDocumentProps) {
  const { definition, report, resourceName, subject, ownScopeNote, generatedAt, children } = props;
  const element = useRef<HTMLDivElement>(null);
  const filters = describeFilters(report, definition);
  const generated = new Date(generatedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const title = `${resourceName} — ${definition.name}, ${report.start} – ${report.end}`;

  function print() {
    if (element.current) printElement(element.current, title);
  }

  return (
    <article className="smarter-report-document" ref={element} aria-label={definition.name}>
      <header className="smarter-report-header">
        <div>
          <h3 className="smarter-report-title">{definition.name}</h3>
          <div className="smarter-report-muted">
            {subject}
            {filters && ` · ${filters}`}
          </div>
          <div className="smarter-report-muted">
            {report.scope === "own" && `${ownScopeNote} `}
            {interpolate(gettext("Generated %(when)s."), { when: generated })}
          </div>
        </div>
        <button type="button" className={`btn btn-sm btn-primary ${NO_PRINT_CLASS}`} onClick={print}>
          <i className="bi bi-printer me-2" aria-hidden="true" />
          {gettext("Print")}
        </button>
      </header>
      {children}
    </article>
  );
}

export function UsageReports<D extends ReportDefinition, M extends string, R extends UsageReportBase>(
  props: UsageReportsProps<D, M, R>,
) {
  type K = D["kind"];
  const { queryKey, fetchReport, reports, rankingMetrics, whyNot, isOffered, resourceName, subject } = props;
  const [kind, setKind] = useState<K | null>(null);
  const [parameters, setParameters] = useState<ReportParameters<M>>(() => {
    const { start, end } = currentBillingPeriod();
    return { granularity: "day", start, end, user: null, apiKey: null, rankBy: rankingMetrics[0].value };
  });
  const [submitted, setSubmitted] = useState<SubmittedReport<K, M> | null>(null);
  const queryClient = useSmarterQueryClient();

  // the range without filters: the form's default range, the filters' choices, and the scope, which says whether
  // the user sees other users' usage. Each report is a query of the console's cache.
  const rangeQuery: UsageQuery = { granularity: "day", start: parameters.start, end: parameters.end };
  if (kind !== null && findReport(reports, kind).takesGranularity) rangeQuery.granularity = parameters.granularity;
  const range = useQuery(
    {
      queryKey: [...queryKey, rangeQuery],
      queryFn: ({ signal }) => fetchReport(rangeQuery, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const output = useQuery(
    {
      queryKey: [...queryKey, submitted?.query],
      queryFn: ({ signal }) => fetchReport(submitted!.query, signal),
      enabled: submitted !== null,
    },
    queryClient,
  );

  const rangeReport = range.data ?? null;

  function choose(chosen: K) {
    setKind(chosen);
    setSubmitted(null);
  }

  function backToMenu() {
    setKind(null);
    setSubmitted(null);
  }

  function run() {
    if (kind === null) return;
    const definition = findReport(reports, kind);
    setSubmitted({ kind, query: reportQuery(definition, parameters), rankBy: parameters.rankBy });
  }

  if (kind === null) {
    const offered = reports.filter((definition) => (isOffered ? isOffered(definition, rangeReport) : true));
    const reasonNot = (definition: D) => (rangeReport === null ? null : whyNot(definition, rangeReport.scope));
    return (
      <div className="smarter-reports">
        <p className="smarter-report-muted mb-0">
          {gettext("Choose a report, set its parameters, then print it or download its tables as CSV.")}
        </p>
        <ReportMenu reports={offered} reasonNot={reasonNot} onChoose={choose} />
      </div>
    );
  }

  const definition = findReport(reports, kind);
  const failure = output.isError ? output.error.message : range.isError ? range.error.message : "";
  const report = output.data;
  return (
    <div className="smarter-reports">
      <div className="smarter-report-intro">
        <button type="button" className="btn btn-link btn-sm smarter-report-back" onClick={backToMenu}>
          <i className="bi bi-arrow-left me-1" aria-hidden="true" />
          {gettext("All reports")}
        </button>
        <h3 className="smarter-report-title">{definition.name}</h3>
        <p className="smarter-report-muted mb-0">{definition.description}</p>
      </div>
      <ParametersForm
        definition={definition}
        parameters={parameters}
        rangeReport={rangeReport}
        rankingMetrics={rankingMetrics}
        onChange={setParameters}
        onRun={run}
      />
      {failure && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The usage report failed: %(error)s"), { error: failure })}
        </div>
      )}
      {submitted !== null && output.isPending && <SkeletonChart height={CHART_HEIGHT} />}
      {submitted !== null && report && (
        <ReportDocument
          definition={findReport(reports, submitted.kind)}
          report={report}
          resourceName={resourceName(report)}
          subject={subject(
            report,
            interpolate(gettext("%(start)s to %(end)s (UTC)"), { start: report.start, end: report.end }),
          )}
          ownScopeNote={props.ownScopeNote}
          generatedAt={output.dataUpdatedAt}
        >
          {props.renderBody({ kind: submitted.kind, report, rankBy: submitted.rankBy })}
        </ReportDocument>
      )}
    </div>
  );
}

export default UsageReports;
