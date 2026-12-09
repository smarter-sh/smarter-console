import type { BudgetPeriod, BudgetSeriesRow, BudgetUnit } from "./format";

/** The status of a budget attached to a resource, from /api/web/dashboard/budgets/. */
export interface BudgetStatus {
  budget: string;
  resource_locator: string;
  is_active: boolean;
  unit: BudgetUnit;
  period: BudgetPeriod;
  action: "block" | "warn";
  start_date: string;
  expires_at: string | null;
  is_expired: boolean;
  period_start: string;
  period_end: string;
  periodic_limit: number;
  periodic_actual: number;
  periodic_percent: number | null;
  absolute_limit: number;
  absolute_actual: number;
  absolute_percent: number | null;
  is_locked: boolean;
  lock_reason: string | null;
}

/**
 * A budget that the chart offers, from /api/web/dashboard/budgets/chart/: its status, and the kind and name of its
 * resource, for its label, which are null for a resource that no longer exists.
 */
export interface ChartedBudget extends BudgetStatus {
  resource_kind: string | null;
  resource_name: string | null;
}

/** One budget of a resource, with its series, from /api/web/dashboard/budgets/<locator>/series/. */
export interface BudgetSeries {
  status: BudgetStatus;
  series: BudgetSeriesRow[];
}
