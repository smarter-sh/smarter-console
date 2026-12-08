/**
 * Usage React Component
 *
 * The Usage tab of a Proxy's detail (see TabbedListView and ResourceDetail in @smarter/common): the requests that
 * the Proxy forwarded, their tokens, cost and errors, over a range of days, weeks, months or years. See
 * smarter.apps.proxy.reports.usage in the Smarter backend, which builds the report.
 *
 * - Controls: the granularity, the range, and filters by user and by API key.
 * - The range's totals: requests, tokens, cost and the error rate.
 * - The trend: a bar per period, of the chosen metric (cost, tokens, requests or errors).
 * - The detail: a row per period, with the range's totals, and a CSV download of the rows.
 * - The usage by user and by API key over the range. Choosing one filters the report by it.
 *
 * Who sees what is the backend's decision: an account's admins see every user and key of their account, other
 * users see their own requests only (the report's scope is then "own", and it has no breakdown by user).
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - object (Proxy): The Proxy.
 *
 * Usage:
 * <Usage sessionContext={sessionContext} object={proxy} onRequery={onRequery} />
 */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCost, formatCount, gettext, interpolate, SkeletonChart, useSmarterQueryClient } from "@smarter/common";

import type { ProxyDetailViewProps } from "../../lib/Types";
import type { ProxyUsageApiKey, ProxyUsageQuery, ProxyUsageReport, ProxyUsageUser } from "../../contract.gen";

import { fetchUsageReport, NO_API_KEY, PROXY_USAGE_QUERY_KEY } from "./api";
import {
  csvFileName,
  formatErrorRate,
  formatInteger,
  formatMetric,
  formatMetricInFull,
  GRANULARITIES,
  METRICS,
  periodLabel,
  periodName,
  reportCsv,
  type Granularity,
  type Metric,
} from "./format";
import "./styles.css";

/** The chart's height, in pixels. */
const CHART_HEIGHT = 260;

/** The color of the trend's bars: the theme's primary color, which follows the console's light and dark modes. */
const BAR_COLOR = "var(--bs-primary)";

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

/** The name of a user of the report: their username, or a placeholder for a user who was deleted. */
function userName(user: ProxyUsageUser): string {
  if (user.username) return user.username;
  return gettext("(deleted user)");
}

/** The name of an API key of the report: its name, or what stands in for requests without a key. */
function apiKeyName(apiKey: ProxyUsageApiKey): string {
  if (apiKey.keyId === null) return gettext("No API key");
  if (apiKey.name) return apiKey.name;
  return gettext("(deleted key)");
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

/** The detail: a row per period, newest first, with the range's totals and a CSV download. */
function DetailTable({ report }: { report: ProxyUsageReport }) {
  const newestFirst = [...report.periods].reverse();
  const csv = `data:text/csv;charset=utf-8,${encodeURIComponent(reportCsv(report))}`;
  return (
    <section className="smarter-proxy-usage-section">
      <div className="smarter-proxy-usage-section-header">
        <h4 className="smarter-proxy-usage-heading">{gettext("Detail")}</h4>
        <a className="btn btn-sm btn-light" href={csv} download={csvFileName(report)}>
          <i className="ki-outline ki-file-down fs-5" aria-hidden="true" />
          {gettext("Download CSV")}
        </a>
      </div>
      <div className="table-responsive">
        <table className="table table-row-dashed align-middle fs-7 smarter-proxy-usage-table">
          <thead>
            <tr className="text-muted fw-semibold">
              <th scope="col">{gettext("Period")}</th>
              <th scope="col">{gettext("Requests")}</th>
              <th scope="col">{gettext("Errors")}</th>
              <th scope="col">{gettext("Prompt tokens")}</th>
              <th scope="col">{gettext("Completion tokens")}</th>
              <th scope="col">{gettext("Total tokens")}</th>
              <th scope="col">{gettext("Cost")}</th>
            </tr>
          </thead>
          <tbody>
            {newestFirst.map((period) => (
              <tr key={period.start} className={period.requests ? undefined : "smarter-proxy-usage-idle"}>
                <th scope="row" className="fw-normal">
                  {periodName(period, report.granularity)}
                </th>
                <td>{formatInteger(period.requests)}</td>
                <td>{formatInteger(period.errors)}</td>
                <td>{formatInteger(period.promptTokens)}</td>
                <td>{formatInteger(period.completionTokens)}</td>
                <td>{formatInteger(period.totalTokens)}</td>
                <td>{formatCost(period.cost)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="fw-bold">
              <th scope="row">{gettext("Total")}</th>
              <td>{formatInteger(report.totals.requests)}</td>
              <td>{formatInteger(report.totals.errors)}</td>
              <td>{formatInteger(report.totals.promptTokens)}</td>
              <td>{formatInteger(report.totals.completionTokens)}</td>
              <td>{formatInteger(report.totals.totalTokens)}</td>
              <td>{formatCost(report.totals.cost)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

/** One row of a breakdown: a user or an API key, and its usage. */
interface BreakdownRow {
  key: string;
  name: string;
  requests: number;
  errors: number;
  totalTokens: number;
  cost: number;
  /** Filters the report by this row, or null when it can't be, e.g. a deleted user. */
  onSelect: (() => void) | null;
  selected: boolean;
}

/** The usage by user, or by API key, over the range, costliest first. */
function Breakdown({ title, nameHeader, rows }: { title: string; nameHeader: string; rows: BreakdownRow[] }) {
  return (
    <section className="smarter-proxy-usage-section">
      <h4 className="smarter-proxy-usage-heading">{title}</h4>
      {rows.length === 0 ? (
        <p className="smarter-proxy-usage-muted">{gettext("No requests in this range.")}</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 smarter-proxy-usage-table">
            <thead>
              <tr className="text-muted fw-semibold">
                <th scope="col">{nameHeader}</th>
                <th scope="col">{gettext("Requests")}</th>
                <th scope="col">{gettext("Error rate")}</th>
                <th scope="col">{gettext("Tokens")}</th>
                <th scope="col">{gettext("Cost")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className={row.selected ? "smarter-proxy-usage-selected" : undefined}>
                  <th scope="row" className="fw-normal">
                    {row.onSelect && !row.selected ? (
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 smarter-proxy-usage-filter"
                        title={interpolate(gettext("Show only %(name)s"), { name: row.name })}
                        onClick={row.onSelect}
                      >
                        {row.name}
                      </button>
                    ) : (
                      row.name
                    )}
                  </th>
                  <td>{formatInteger(row.requests)}</td>
                  <td>{formatErrorRate(row)}</td>
                  <td>{formatInteger(row.totalTokens)}</td>
                  <td>{formatCost(row.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Usage({ sessionContext, object: proxy }: ProxyDetailViewProps) {
  const [granularity, setGranularity] = useState<Granularity>("day");
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [user, setUser] = useState<number | null>(null);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>("cost");
  const ids = {
    granularity: useId(),
    start: useId(),
    end: useId(),
    user: useId(),
    apiKey: useId(),
    metric: useId(),
  };

  const usageQuery: ProxyUsageQuery = { granularity, start, end, user, apiKey };
  // each report is a query of the console's cache. While another one loads, the tab keeps showing the last.
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [PROXY_USAGE_QUERY_KEY, proxy.id, usageQuery],
      queryFn: ({ signal }) => fetchUsageReport(sessionContext, proxy.id, usageQuery, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = query.data ?? null;
  const errorMessage = query.isError ? query.error.message : "";

  /** Another granularity starts from its own default range, which the report then shows. */
  function chooseGranularity(value: Granularity) {
    setGranularity(value);
    setStart(null);
    setEnd(null);
  }

  /** The users that the user filter offers: those in the report, and the chosen one, if it isn't. */
  const userOptions: { value: number; label: string }[] = [];
  for (const row of report?.users ?? []) {
    if (row.userProfileId === null) continue;
    userOptions.push({ value: row.userProfileId, label: userName(row) });
  }
  if (user !== null && !userOptions.some((option) => option.value === user)) {
    userOptions.push({ value: user, label: interpolate(gettext("User %(id)s"), { id: user }) });
  }

  /** The API keys that the key filter offers: those in the report, and the chosen one, if it isn't. */
  const apiKeyOptions: { value: string; label: string }[] = [];
  for (const row of report?.apiKeys ?? []) {
    apiKeyOptions.push({ value: row.keyId ?? NO_API_KEY, label: apiKeyName(row) });
  }
  if (apiKey !== null && !apiKeyOptions.some((option) => option.value === apiKey)) {
    const label = apiKey === NO_API_KEY ? gettext("No API key") : apiKey;
    apiKeyOptions.push({ value: apiKey, label });
  }

  const showsUsers = report !== null && report.scope !== "own";

  const userRows: BreakdownRow[] = [];
  for (const row of report?.users ?? []) {
    const profileId = row.userProfileId;
    userRows.push({
      key: String(profileId ?? `deleted-${row.username}`),
      name: userName(row),
      requests: row.requests,
      errors: row.errors,
      totalTokens: row.totalTokens,
      cost: row.cost,
      onSelect: profileId === null ? null : () => setUser(profileId),
      selected: profileId !== null && profileId === user,
    });
  }

  const apiKeyRows: BreakdownRow[] = [];
  for (const row of report?.apiKeys ?? []) {
    const value = row.keyId ?? NO_API_KEY;
    apiKeyRows.push({
      key: value,
      name: apiKeyName(row),
      requests: row.requests,
      errors: row.errors,
      totalTokens: row.totalTokens,
      cost: row.cost,
      onSelect: () => setApiKey(value),
      selected: value === apiKey,
    });
  }

  return (
    <div className="smarter-proxy-usage">
      <div className="smarter-proxy-usage-controls">
        <div className="smarter-proxy-usage-control">
          <label htmlFor={ids.granularity}>{gettext("Granularity")}</label>
          <select
            id={ids.granularity}
            className="form-select form-select-sm"
            value={granularity}
            onChange={(event) => chooseGranularity(event.target.value as Granularity)}
          >
            {GRANULARITIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="smarter-proxy-usage-control">
          <label htmlFor={ids.start}>{gettext("From")}</label>
          <input
            id={ids.start}
            type="date"
            className="form-control form-control-sm"
            value={start ?? report?.start ?? ""}
            onChange={(event) => setStart(event.target.value || null)}
          />
        </div>
        <div className="smarter-proxy-usage-control">
          <label htmlFor={ids.end}>{gettext("To")}</label>
          <input
            id={ids.end}
            type="date"
            className="form-control form-control-sm"
            value={end ?? report?.end ?? ""}
            onChange={(event) => setEnd(event.target.value || null)}
          />
        </div>
        {showsUsers && (
          <div className="smarter-proxy-usage-control">
            <label htmlFor={ids.user}>{gettext("User")}</label>
            <select
              id={ids.user}
              className="form-select form-select-sm"
              value={user === null ? "" : String(user)}
              onChange={(event) => setUser(event.target.value ? Number(event.target.value) : null)}
            >
              <option value="">{gettext("All users")}</option>
              {userOptions.map((option) => (
                <option key={option.value} value={String(option.value)}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="smarter-proxy-usage-control">
          <label htmlFor={ids.apiKey}>{gettext("API key")}</label>
          <select
            id={ids.apiKey}
            className="form-select form-select-sm"
            value={apiKey ?? ""}
            onChange={(event) => setApiKey(event.target.value || null)}
          >
            <option value="">{gettext("All API keys")}</option>
            {apiKeyOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {query.isFetching && report !== null && (
          <span className="smarter-proxy-usage-muted" role="status">
            {gettext("Refreshing…")}
          </span>
        )}
      </div>

      {errorMessage && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The usage report failed: %(error)s"), { error: errorMessage })}
        </div>
      )}

      {report === null && !errorMessage && <SkeletonChart height={CHART_HEIGHT} />}

      {report !== null && (
        <>
          {report.scope === "own" && (
            <p className="smarter-proxy-usage-muted mb-0">{gettext("Your own requests through this Proxy.")}</p>
          )}
          <div className="smarter-proxy-usage-summary">
            <Stat value={formatCount(report.totals.requests)} label={gettext("Requests")} />
            <Stat value={formatCount(report.totals.totalTokens)} label={gettext("Tokens")} />
            <Stat value={formatCost(report.totals.cost)} label={gettext("Cost")} />
            <Stat value={formatErrorRate(report.totals)} label={gettext("Error rate")} />
          </div>

          <section className="smarter-proxy-usage-section">
            <div className="smarter-proxy-usage-section-header">
              <h4 className="smarter-proxy-usage-heading">{gettext("Trend")}</h4>
              <div className="smarter-proxy-usage-control smarter-proxy-usage-control-inline">
                <label htmlFor={ids.metric}>{gettext("Show")}</label>
                <select
                  id={ids.metric}
                  className="form-select form-select-sm"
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
            </div>
            {report.totals.requests === 0 && (
              <p className="smarter-proxy-usage-muted">{gettext("No requests in this range.")}</p>
            )}
            <TrendChart report={report} metric={metric} />
          </section>

          <DetailTable report={report} />

          <div className="smarter-proxy-usage-breakdowns">
            {showsUsers && <Breakdown title={gettext("By user")} nameHeader={gettext("User")} rows={userRows} />}
            <Breakdown title={gettext("By API key")} nameHeader={gettext("API key")} rows={apiKeyRows} />
          </div>
        </>
      )}
    </div>
  );
}

export default Usage;
