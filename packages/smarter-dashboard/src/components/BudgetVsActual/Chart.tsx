/**
 * BudgetVsActualChart
 *
 * Charts the budget versus the actual spending of the last 12 billing periods of one of the budgets that the chart
 * offers the user (see chartedBudgets.ts). With more than one, e.g. a staff user's account and its active users, a
 * menu chooses which, by the budget and the kind and name of its resource. With one, e.g. an ordinary user's own,
 * there is no menu.
 */
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { gettext, interpolate, interpolateNodes, SkeletonChart, useSmarterQueryClient } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import BudgetChart from "./BudgetChart";
import { budgetLabel, budgetsBase, postJson, useChartedBudgets } from "./chartedBudgets";
import { formatAmount } from "./format";
import type { BudgetSeries, BudgetStatus } from "./types";
import { dashboardQueryKey } from "../../hooks/useDashboardApi";

const PERIODS = 12;

const keyOf = (status: BudgetStatus) => `${status.budget}|${status.resource_locator}`;

function Usage({
  label,
  actual,
  limit,
  percent,
  status,
}: {
  label: string;
  actual: number;
  limit: number;
  percent: number | null;
  status: BudgetStatus;
}) {
  if (!limit) return null;
  const over = percent !== null && percent >= 100;
  return (
    <span className={`badge ${over ? "badge-light-danger" : "badge-light-success"} me-2 fs-7`}>
      {interpolateNodes(gettext("%(label)s: %(amount)s of %(amount2)s"), {
        label,
        amount: formatAmount(actual, status.unit),
        amount2: formatAmount(limit, status.unit),
      })}
      {percent !== null ? ` (${percent}%)` : ""}
    </span>
  );
}

export default function BudgetVsActualChart({
  sessionContext,
  apiUrl,
}: {
  sessionContext: SessionContext;
  apiUrl: string;
}) {
  // the budgets, and the chosen budget's series, are queries of the console's cache, which shows them at once when
  // the dashboard opens again. The budgets are the card's query too, which hides it when there are none.
  const queryClient = useSmarterQueryClient();
  const statusesQuery = useChartedBudgets(sessionContext, apiUrl);
  const statuses = statusesQuery.data ?? null;
  // the budget that the user chose, or the first.
  const [chosen, setSelected] = useState<string>("");
  const selected = chosen || (statuses && statuses.length > 0 ? keyOf(statuses[0]) : "");
  const status = useMemo(() => statuses?.find((s) => keyOf(s) === selected) ?? null, [statuses, selected]);

  const seriesUrl = status
    ? `${budgetsBase(apiUrl)}${encodeURIComponent(status.resource_locator)}/series/?periods=${PERIODS}`
    : "";
  const seriesQuery = useQuery(
    {
      queryKey: dashboardQueryKey(seriesUrl),
      queryFn: ({ signal }) => postJson<BudgetSeries[]>(sessionContext, seriesUrl, signal, "budget series"),
      enabled: !!status,
    },
    queryClient,
  );
  const series = (status && seriesQuery.data?.find((s) => s.status.budget === status.budget)) ?? null;
  const failed = [statusesQuery, seriesQuery].find((query) => query.isError);
  const errMessage = failed?.error?.message ?? "";

  if (statuses === null && !errMessage) return <SkeletonChart height={320} controls />;

  return (
    <div>
      {errMessage && <div style={{ color: "#b91c1c", marginBottom: "0.5rem", fontSize: "0.9rem" }}>{errMessage}</div>}
      {status && (
        <div className="d-flex flex-wrap align-items-center mb-4 gap-2">
          {/* a menu only when there is a choice; a single budget is named in the card's subtitle. */}
          {statuses && statuses.length > 1 && (
            <select
              className="form-select form-select-sm w-auto"
              aria-label={gettext("Budget")}
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              {statuses.map((s) => (
                <option key={keyOf(s)} value={keyOf(s)}>
                  {budgetLabel(s)}
                </option>
              ))}
            </select>
          )}
          <Usage
            label={interpolate(gettext("This %(period)s"), { period: status.period })}
            actual={status.periodic_actual}
            limit={status.periodic_limit}
            percent={status.periodic_percent}
            status={status}
          />
          <Usage
            label={gettext("Total")}
            actual={status.absolute_actual}
            limit={status.absolute_limit}
            percent={status.absolute_percent}
            status={status}
          />
          {status.is_locked && (
            <span className="badge badge-danger fs-7" title={status.lock_reason ?? ""}>
              {gettext("Blocked")}
            </span>
          )}
          {status.is_expired && <span className="badge badge-light fs-7">{gettext("Ended")}</span>}
        </div>
      )}
      {/* the chosen budget's series, or its skeleton while it loads. */}
      {status && !series && !errMessage && <SkeletonChart height={320} />}
      {status && series && (
        <BudgetChart
          series={series.series}
          unit={status.unit}
          period={status.period}
          periodicLimit={status.periodic_limit}
        />
      )}
    </div>
  );
}
