/**
 * Formatting of the API key manager's numbers: amounts in USD, token counts, a budget's spending, and the totals of
 * a list of keys.
 */
import { currentLanguage, gettext, interpolate } from "../../lib/i18n";
import type { ApiKeyBudget, ApiKeyItem } from "../../contract.gen";

/** An amount in USD, e.g. "$1.25", or "$0.0042" for an amount under a cent. */
export function formatCost(cost: number): string {
  const digits = cost > 0 && cost < 0.01 ? 4 : 2;
  const formatter = new Intl.NumberFormat(currentLanguage(), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return formatter.format(cost);
}

/** A count, compact when it is large, e.g. "950", "12.3K" or "4.1M". */
export function formatCount(count: number): string {
  const formatter = new Intl.NumberFormat(currentLanguage(), { notation: "compact", maximumFractionDigits: 1 });
  return formatter.format(count);
}

/** An amount in a budget's unit: USD, or tokens. */
export function formatBudgetAmount(budget: Pick<ApiKeyBudget, "unit">, amount: number): string {
  if (budget.unit === "cost") return formatCost(amount);
  return interpolate(gettext("%(count)s tokens"), { count: formatCount(amount) });
}

/** A budget period's name, e.g. "per day". */
export function formatPeriod(period: ApiKeyBudget["period"]): string {
  const names: Record<ApiKeyBudget["period"], string> = {
    hour: gettext("per hour"),
    day: gettext("per day"),
    week: gettext("per week"),
    month: gettext("per month"),
  };
  return names[period];
}

/** How much of a budget is spent: a percentage of its periodic limit, else of its absolute limit, else null. */
export function budgetPercent(budget: ApiKeyBudget): number | null {
  if (budget.periodicPercent !== null) return Math.min(100, budget.periodicPercent);
  if (budget.absoluteLimit > 0) return Math.min(100, (budget.absoluteActual / budget.absoluteLimit) * 100);
  return null;
}

/** The tone of a budget's bar: red when it blocks the key, amber past 80%, else green. */
export function budgetTone(budget: ApiKeyBudget): "danger" | "warning" | "success" {
  if (budget.isLocked) return "danger";
  const percent = budgetPercent(budget);
  if (percent !== null && percent >= 80) return "warning";
  return "success";
}

/** The totals of a list of keys. */
export interface ApiKeyTotals {
  active: number;
  requests: number;
  tokens: number;
  cost: number;
}

/** The totals of a list of keys: how many are active, and their usage. */
export function totals(keys: ApiKeyItem[]): ApiKeyTotals {
  const retval: ApiKeyTotals = { active: 0, requests: 0, tokens: 0, cost: 0 };
  for (const key of keys) {
    if (key.status === "active") retval.active += 1;
    retval.requests += key.usage.requests;
    retval.tokens += key.usage.totalTokens;
    retval.cost += key.usage.cost;
  }
  return retval;
}
