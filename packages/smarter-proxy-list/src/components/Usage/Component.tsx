/**
 * Usage React Component
 *
 * The Reports tab of a Proxy's detail (see TabbedListView and ResourceDetail in @smarter/common): reports of the
 * requests that the Proxy forwarded, their tokens, cost and errors. See smarter.apps.proxy.api.web.reports.usage in
 * the Smarter backend, which builds the usage report that each of them shows a part of.
 *
 * 1. The menu: the reports (see ./reports): usage by period, API key, user, account, model and path, the Top 10,
 *    and errors.
 * 2. The chosen report's parameters: its range, by default the current billing period (this calendar month, in
 *    UTC), and, as the report takes them, its granularity, the metric that it ranks by, and filters by user and by
 *    API key. The filters offer the users and keys of the range.
 * 3. Run report: the report, as a document with its parameters, its totals, a chart for the reports per period, and
 *    its tables, each with a CSV download. Print prints the document alone.
 *
 * Who sees what is the backend's decision: an account's admins see every user and key of their account, other
 * users see their own requests only (the report's scope is then "own", and there is no report by user), and only a
 * superuser sees other accounts' (scope "all", which the report by account needs).
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - object (Proxy): The Proxy.
 *
 * Usage:
 * <Usage sessionContext={sessionContext} object={proxy} onRequery={onRequery} />
 */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCost, formatCount, gettext, interpolate, SkeletonChart, useSmarterQueryClient } from "@smarter/common";

import type { ProxyDetailViewProps } from "../../lib/Types";
import type { ProxyUsageQuery, ProxyUsageReport } from "../../contract.gen";

/** Whose requests the user sees: everyone's, their account's, or their own. */
type UsageScope = ProxyUsageReport["scope"];

import { fetchUsageReport, NO_API_KEY, PROXY_USAGE_QUERY_KEY } from "./api";
import {
  formatErrorRate,
  formatMetric,
  formatMetricInFull,
  GRANULARITIES,
  METRICS,
  periodLabel,
  periodName,
  type Granularity,
  type Metric,
} from "./format";
import { NO_PRINT_CLASS, printElement } from "./print";
import {
  apiKeyName,
  canRun,
  currentBillingPeriod,
  REPORTS,
  reportDefinition,
  reportQuery,
  reportTables,
  tableCsv,
  tableCsvFileName,
  userName,
  whyNot,
  type ReportCell,
  type ReportColumn,
  type ReportDefinition,
  type ReportKind,
  type ReportParameters,
  type ReportTable,
} from "./reports";
import "./styles.css";

/** The chart's height, in pixels. */
const CHART_HEIGHT = 260;

/** The color of the trend's bars: the theme's primary color, which follows the console's light and dark modes. */
const BAR_COLOR = "var(--bs-primary)";

/** The parameters of a report that hasn't been changed: the days of the current billing period, without filters. */
function defaultParameters(): ReportParameters {
  const { start, end } = currentBillingPeriod();
  return { granularity: "day", start, end, user: null, apiKey: null, rankBy: "cost" };
}

/** A report that has run: which, its query, and the metric that it ranks by. */
interface SubmittedReport {
  kind: ReportKind;
  query: ProxyUsageQuery;
  rankBy: Metric;
}

/** A choice of a filter. */
interface Option<T> {
  value: T;
  label: string;
}

/** A number of the range's totals, named by its label. */
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="smarter-proxy-usage-stat" role="group" aria-label={label}>
      <span className="smarter-proxy-usage-stat-value">{value}</span>
      <span className="smarter-proxy-usage-stat-label" aria-hidden="true">
        {label}
      </span>
    </div>
  );
}

/** The chart's title, e.g. "Cost per day". */
function chartTitle(metric: Metric, granularity: Granularity): string {
  const metricName = METRICS.find((option) => option.value === metric)?.label ?? metric;
  const titles: Record<Granularity, string> = {
    day: gettext("%(metric)s per day"),
    week: gettext("%(metric)s per week"),
    month: gettext("%(metric)s per month"),
    year: gettext("%(metric)s per year"),
  };
  return interpolate(titles[granularity], { metric: metricName });
}

/** The trend: a bar per period, of one metric. */
function TrendChart({ report, metric }: { report: ProxyUsageReport; metric: Metric }) {
  const rows = [];
  for (const period of report.periods) {
    rows.push({
      label: periodLabel(period.start, report.granularity),
      name: periodName(period, report.granularity),
      value: period[metric],
    });
  }
  const title = chartTitle(metric, report.granularity);
  return (
    <figure className="smarter-proxy-usage-chart" aria-label={title}>
      <figcaption className="smarter-proxy-usage-caption">{title}</figcaption>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--bs-gray-200)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "var(--bs-gray-300)" }}
            tick={{ fill: "var(--bs-gray-600)", fontSize: 12 }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--bs-gray-600)", fontSize: 12 }}
            tickFormatter={(value: number) => formatMetric(metric, value)}
            allowDecimals={metric === "cost"}
            width={64}
          />
          <Tooltip
            cursor={{ fill: "var(--bs-gray-100)" }}
            labelFormatter={(_label, payload) => {
              const row = payload?.[0]?.payload as { name?: string } | undefined;
              return row?.name ?? "";
            }}
            formatter={(value) => {
              const label = METRICS.find((option) => option.value === metric)?.label ?? metric;
              const text = typeof value === "number" ? formatMetricInFull(metric, value) : String(value ?? "");
              return [text, label];
            }}
          />
          <Bar dataKey="value" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}

/** The class of a column's cells: numbers align to the right, so that their digits line up. */
function alignment(column: ReportColumn | undefined): string | undefined {
  if (column?.numeric) return "text-end";
  return undefined;
}

/** A row of a table: its first cell names the row. */
function TableRow({ cells, columns, bold }: { cells: ReportCell[]; columns: ReportColumn[]; bold: boolean }) {
  return (
    <tr className={bold ? "fw-bold" : undefined}>
      {cells.map((cell, index) =>
        index === 0 ? (
          <th key={index} scope="row" className={bold ? undefined : "fw-normal"}>
            {cell.text}
          </th>
        ) : (
          <td key={index} className={alignment(columns[index])}>
            {cell.text}
          </td>
        ),
      )}
    </tr>
  );
}

/** A table of a report, in a card of its own, with its CSV download. */
function ReportTableView({ report, table }: { report: ProxyUsageReport; table: ReportTable }) {
  const csv = `data:text/csv;charset=utf-8,${encodeURIComponent(tableCsv(table))}`;
  return (
    <section className="smarter-proxy-report-card">
      <div className="smarter-proxy-report-card-header">
        <h4 className="smarter-proxy-usage-heading">{table.title}</h4>
        <a
          className={`btn btn-sm btn-light border ${NO_PRINT_CLASS}`}
          href={csv}
          download={tableCsvFileName(report, table)}
          aria-label={interpolate(gettext("Download %(table)s as CSV"), { table: table.title })}
        >
          <i className="ki-outline ki-file-down fs-5" aria-hidden="true" />
          {gettext("Download CSV")}
        </a>
      </div>
      {table.rows.length === 0 ? (
        <p className="smarter-proxy-usage-muted smarter-proxy-report-card-empty">{table.empty}</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 mb-0 smarter-proxy-usage-table">
            <thead>
              <tr className="text-muted fw-semibold">
                {table.columns.map((column) => (
                  <th key={column.csvHeader} scope="col" className={alignment(column)}>
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <TableRow key={index} cells={row} columns={table.columns} bold={false} />
              ))}
            </tbody>
            {table.totals && (
              <tfoot>
                <TableRow cells={table.totals} columns={table.columns} bold />
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}

/**
 * The menu of reports. A report of other users', or other accounts', requests is offered only to those who see them;
 * until the scope is known, every report is.
 */
function ReportMenu({ scope, onChoose }: { scope: UsageScope | null; onChoose: (kind: ReportKind) => void }) {
  return (
    <div className="smarter-proxy-report-menu">
      {REPORTS.map((report) => {
        const unavailable = scope !== null && !canRun(report, scope);
        return (
          <button
            key={report.kind}
            type="button"
            className="smarter-proxy-report-choice"
            onClick={() => onChoose(report.kind)}
            disabled={unavailable}
          >
            <span className="smarter-proxy-report-choice-name">{report.name}</span>
            <span className="smarter-proxy-usage-muted">{unavailable ? whyNot(report) : report.description}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The users and API keys of a report, as the filters' choices, with the chosen ones, if they aren't in it. */
function filterOptions(report: ProxyUsageReport | null, parameters: ReportParameters) {
  const users: Option<number>[] = [];
  for (const row of report?.users ?? []) {
    if (row.userProfileId === null) continue;
    users.push({ value: row.userProfileId, label: userName(row.username) });
  }
  const chosenUser = parameters.user;
  if (chosenUser !== null && !users.some((option) => option.value === chosenUser)) {
    users.push({ value: chosenUser, label: interpolate(gettext("User %(id)s"), { id: chosenUser }) });
  }
  const apiKeys: Option<string>[] = [];
  for (const row of report?.apiKeys ?? []) {
    apiKeys.push({ value: row.keyId ?? NO_API_KEY, label: apiKeyName(row.keyId, row.name) });
  }
  const chosenKey = parameters.apiKey;
  if (chosenKey !== null && !apiKeys.some((option) => option.value === chosenKey)) {
    const label = chosenKey === NO_API_KEY ? gettext("No API key") : chosenKey;
    apiKeys.push({ value: chosenKey, label });
  }
  return { users, apiKeys };
}

interface ParametersFormProps {
  definition: ReportDefinition;
  parameters: ReportParameters;
  /** The report of the range without filters: its default range, and the filters' choices. */
  rangeReport: ProxyUsageReport | null;
  onChange: (parameters: ReportParameters) => void;
  onRun: () => void;
  onBack: () => void;
}

/** A report's parameters, and the buttons that run it, or go back to the menu. */
function ParametersForm({ definition, parameters, rangeReport, onChange, onRun, onBack }: ParametersFormProps) {
  const ids = { granularity: useId(), rankBy: useId(), start: useId(), end: useId(), user: useId(), apiKey: useId() };
  const { users, apiKeys } = filterOptions(rangeReport, parameters);
  const showsUser = definition.takesUser && rangeReport !== null && rangeReport.scope !== "own";

  return (
    <form
      className="smarter-proxy-usage-controls"
      aria-label={interpolate(gettext("Parameters of %(report)s"), { report: definition.name })}
      onSubmit={(event) => {
        event.preventDefault();
        onRun();
      }}
    >
      {definition.takesGranularity && (
        <div className="smarter-proxy-usage-control">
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
        <div className="smarter-proxy-usage-control">
          <label htmlFor={ids.rankBy}>{gettext("Rank by")}</label>
          <select
            id={ids.rankBy}
            className="form-select form-select-sm"
            value={parameters.rankBy}
            onChange={(event) => onChange({ ...parameters, rankBy: event.target.value as Metric })}
          >
            {METRICS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="smarter-proxy-usage-control">
        <label htmlFor={ids.start}>{gettext("From")}</label>
        <input
          id={ids.start}
          type="date"
          className="form-control form-control-sm"
          value={parameters.start ?? rangeReport?.start ?? ""}
          onChange={(event) => onChange({ ...parameters, start: event.target.value || null })}
        />
      </div>
      <div className="smarter-proxy-usage-control">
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
        <div className="smarter-proxy-usage-control">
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
        <div className="smarter-proxy-usage-control">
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
      <div className="smarter-proxy-usage-control-inline">
        <button type="submit" className="btn btn-sm btn-primary">
          {gettext("Run report")}
        </button>
        <button type="button" className="btn btn-sm btn-light" onClick={onBack}>
          {gettext("All reports")}
        </button>
      </div>
    </form>
  );
}

/** The filters of a report, named, e.g. "User: admin · API key: production_backend", or "". */
function describeFilters(report: ProxyUsageReport, kind: ReportKind): string {
  const definition = reportDefinition(kind);
  const parts: string[] = [];
  if (definition.takesUser && report.user !== null) {
    const user = report.users.find((row) => row.userProfileId === report.user);
    const name = user ? userName(user.username) : String(report.user);
    parts.push(interpolate(gettext("User: %(name)s"), { name }));
  }
  if (definition.takesApiKey && report.apiKey !== null) {
    const keyId = report.apiKey === NO_API_KEY ? null : report.apiKey;
    const apiKey = report.apiKeys.find((row) => row.keyId === keyId);
    const name = apiKey ? apiKeyName(apiKey.keyId, apiKey.name) : apiKeyName(keyId, report.apiKey);
    parts.push(interpolate(gettext("API key: %(name)s"), { name }));
  }
  return parts.join(" · ");
}

interface ReportOutputProps {
  kind: ReportKind;
  report: ProxyUsageReport;
  /** The metric that the Top 10 ranks by. */
  rankBy: Metric;
  /** When the report was fetched, in milliseconds since the epoch. */
  generatedAt: number;
}

/** A report, as a document: its title, parameters, totals, chart and tables, which Print prints alone. */
function ReportOutput({ kind, report, rankBy, generatedAt }: ReportOutputProps) {
  const element = useRef<HTMLDivElement>(null);
  const metricId = useId();
  const [metric, setMetric] = useState<Metric>("cost");
  const definition = reportDefinition(kind);
  const filters = describeFilters(report, kind);
  const range = interpolate(gettext("%(start)s to %(end)s (UTC)"), { start: report.start, end: report.end });
  const generated = new Date(generatedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const title = `${report.proxyName} — ${definition.name}, ${report.start} – ${report.end}`;

  function print() {
    if (element.current) printElement(element.current, title);
  }

  return (
    <article className="smarter-proxy-report" ref={element} aria-label={definition.name}>
      <header className="smarter-proxy-report-header">
        <div>
          <h3 className="smarter-proxy-report-title">{definition.name}</h3>
          <div className="smarter-proxy-usage-muted">
            {interpolate(gettext("Proxy %(name)s · %(range)s"), { name: report.proxyName, range })}
            {filters && ` · ${filters}`}
          </div>
          <div className="smarter-proxy-usage-muted">
            {report.scope === "own" && `${gettext("Your own requests only.")} `}
            {interpolate(gettext("Generated %(when)s."), { when: generated })}
          </div>
        </div>
        <button type="button" className={`btn btn-primary ${NO_PRINT_CLASS}`} onClick={print}>
          <i className="bi bi-printer me-2" aria-hidden="true" />
          {gettext("Print")}
        </button>
      </header>

      <div className="smarter-proxy-usage-summary">
        <Stat value={formatCount(report.totals.requests)} label={gettext("Requests")} />
        <Stat value={formatCount(report.totals.totalTokens)} label={gettext("Tokens")} />
        <Stat value={formatCost(report.totals.cost)} label={gettext("Cost")} />
        <Stat value={formatErrorRate(report.totals)} label={gettext("Error rate")} />
      </div>

      {kind === "period" && (
        <section className="smarter-proxy-usage-section">
          <div className={`smarter-proxy-usage-control smarter-proxy-usage-control-inline ${NO_PRINT_CLASS}`}>
            <label htmlFor={metricId}>{gettext("Chart")}</label>
            <select
              id={metricId}
              className="form-select form-select-sm w-auto"
              value={metric}
              onChange={(event) => setMetric(event.target.value as Metric)}
            >
              {METRICS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <TrendChart report={report} metric={metric} />
        </section>
      )}
      {kind === "errors" && <TrendChart report={report} metric="errors" />}

      <div className="smarter-proxy-report-tables">
        {reportTables(kind, report, rankBy).map((table) => (
          <ReportTableView key={table.csvName} report={report} table={table} />
        ))}
      </div>
    </article>
  );
}

function Usage({ sessionContext, object: proxy }: ProxyDetailViewProps) {
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [parameters, setParameters] = useState<ReportParameters>(defaultParameters);
  const [submitted, setSubmitted] = useState<SubmittedReport | null>(null);
  const queryClient = useSmarterQueryClient();

  // the range without filters: the form's default range, the filters' choices, and the scope, which says whether
  // the user sees other users' requests. Each report is a query of the console's cache.
  const rangeQuery: ProxyUsageQuery = { granularity: "day", start: parameters.start, end: parameters.end };
  if (kind !== null && reportDefinition(kind).takesGranularity) rangeQuery.granularity = parameters.granularity;
  const range = useQuery(
    {
      queryKey: [PROXY_USAGE_QUERY_KEY, proxy.id, rangeQuery],
      queryFn: ({ signal }) => fetchUsageReport(sessionContext, proxy.id, rangeQuery, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const output = useQuery(
    {
      queryKey: [PROXY_USAGE_QUERY_KEY, proxy.id, submitted?.query],
      queryFn: ({ signal }) => fetchUsageReport(sessionContext, proxy.id, submitted!.query, signal),
      enabled: submitted !== null,
    },
    queryClient,
  );

  const rangeReport = range.data ?? null;
  const scope = rangeReport ? rangeReport.scope : null;

  function choose(chosen: ReportKind) {
    setKind(chosen);
    setSubmitted(null);
  }

  function backToMenu() {
    setKind(null);
    setSubmitted(null);
  }

  function run() {
    if (kind === null) return;
    setSubmitted({ kind, query: reportQuery(kind, parameters), rankBy: parameters.rankBy });
  }

  if (kind === null) {
    return (
      <div className="smarter-proxy-usage">
        <p className="smarter-proxy-usage-muted mb-0">
          {gettext("Choose a report, set its parameters, then print it or download its tables as CSV.")}
        </p>
        <ReportMenu scope={scope} onChoose={choose} />
      </div>
    );
  }

  const definition = reportDefinition(kind);
  const failure = output.isError ? output.error.message : range.isError ? range.error.message : "";
  return (
    <div className="smarter-proxy-usage">
      <div>
        <h3 className="smarter-proxy-report-title">{definition.name}</h3>
        <p className="smarter-proxy-usage-muted mb-0">{definition.description}</p>
      </div>
      <ParametersForm
        definition={definition}
        parameters={parameters}
        rangeReport={rangeReport}
        onChange={setParameters}
        onRun={run}
        onBack={backToMenu}
      />
      {failure && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The usage report failed: %(error)s"), { error: failure })}
        </div>
      )}
      {submitted !== null && output.isPending && <SkeletonChart height={CHART_HEIGHT} />}
      {submitted !== null && output.data && (
        <ReportOutput
          kind={submitted.kind}
          report={output.data}
          rankBy={submitted.rankBy}
          generatedAt={output.dataUpdatedAt}
        />
      )}
    </div>
  );
}

export default Usage;
