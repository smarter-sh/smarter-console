/**
 * The budgets that the Budget vs Actual chart offers the user, from /api/web/dashboard/budgets/chart/: those that
 * probably interest them, which the api chooses by the user's role (see smarter's BudgetChartView). A user sees the
 * budgets that they are subject to, which may be none, and then the card isn't shown; a staff user their account's
 * budgets, and those of its users who spent recently; a superuser those of every resource that spent recently.
 *
 * The card, which hides itself when there are none, and its chart, which charts one of them, share the query.
 */
import { useQuery } from "@tanstack/react-query";
import { fetchDjangoUrl, useSmarterQueryClient } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import type { ChartedBudget } from "./types";
import { loggerPrefix } from "../../const";
import { dashboardQueryKey } from "../../hooks/useDashboardApi";

/**
 * POSTs an empty body to a budgets api, and returns its JSON.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param url - The api's url.
 * @param signal - Aborts the request, when TanStack Query no longer needs it.
 * @param what - What is fetched, for the console's log.
 * @returns The response.
 * @throws Error - With the status, and the api's error or the status text, of a failed response.
 */
export async function postJson<T>(
  sessionContext: SessionContext,
  url: string,
  signal: AbortSignal,
  what: string,
): Promise<T> {
  try {
    const response = await fetchDjangoUrl(sessionContext, url, JSON.stringify({}), signal);
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(`(${response.status}) ${body?.error || response.statusText}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error(loggerPrefix, `Error fetching ${what}:`, error);
    throw error;
  }
}

/** A budget's label: the budget, and the kind and name of its resource, or its locator if it no longer exists. */
export function budgetLabel(budget: ChartedBudget): string {
  if (budget.resource_name === null) return `${budget.budget} — ${budget.resource_locator}`;
  return `${budget.budget} — ${budget.resource_kind} ${budget.resource_name}`;
}

/** The budgets api's url, with a trailing slash, under which the chart's budgets and each series are. */
export function budgetsBase(apiUrl: string): string {
  return apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`;
}

/**
 * The budgets that the chart offers the user.
 *
 * @param sessionContext - The request's authentication and headers.
 * @param apiUrl - The budgets api's url, e.g. /api/web/dashboard/budgets/.
 * @returns The query: its data is null until the budgets arrive.
 */
export function useChartedBudgets(sessionContext: SessionContext, apiUrl: string) {
  const queryClient = useSmarterQueryClient();
  const url = `${budgetsBase(apiUrl)}chart/`;
  return useQuery(
    {
      queryKey: dashboardQueryKey(url),
      queryFn: ({ signal }) => postJson<ChartedBudget[]>(sessionContext, url, signal, "charted budgets"),
    },
    queryClient,
  );
}
