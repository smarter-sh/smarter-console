import { describe, expect, it } from "vitest";

import { makeApiKey, makeBudget } from "../../mocks/apiKeys";
import { budgetPercent, budgetTone, formatBudgetAmount, formatCost, formatCount, formatPeriod, totals } from "./format";

describe("formatting", () => {
  it("formats amounts in USD, with more digits under a cent", () => {
    expect(formatCost(1.25)).toBe("$1.25");
    expect(formatCost(0)).toBe("$0.00");
    expect(formatCost(0.0042)).toBe("$0.0042");
  });

  it("formats counts compactly", () => {
    expect(formatCount(950)).toBe("950");
    expect(formatCount(12300)).toBe("12.3K");
  });

  it("formats a budget's amounts in its unit, and its period", () => {
    expect(formatBudgetAmount({ unit: "cost" }, 5)).toBe("$5.00");
    expect(formatBudgetAmount({ unit: "tokens" }, 1000000)).toBe("1M tokens");
    expect(formatPeriod("week")).toBe("per week");
  });
});

describe("budgets", () => {
  it("measure what is spent against the periodic limit, else the absolute one", () => {
    expect(budgetPercent(makeBudget(1, { periodicPercent: 40 }))).toBe(40);
    expect(budgetPercent(makeBudget(1, { periodicPercent: 140 }))).toBe(100);
    expect(budgetPercent(makeBudget(1, { periodicPercent: null, absoluteLimit: 10, absoluteActual: 5 }))).toBe(50);
    expect(budgetPercent(makeBudget(1, { periodicPercent: null, absoluteLimit: 0 }))).toBeNull();
  });

  it("are red when they lock the key, amber past 80%, else green", () => {
    expect(budgetTone(makeBudget(1, { isLocked: true }))).toBe("danger");
    expect(budgetTone(makeBudget(1, { periodicPercent: 85 }))).toBe("warning");
    expect(budgetTone(makeBudget(1, { periodicPercent: 10 }))).toBe("success");
    expect(budgetTone(makeBudget(1, { periodicPercent: null, absoluteLimit: 0 }))).toBe("success");
  });
});

describe("totals", () => {
  it("count the active keys, and add up their usage", () => {
    const keys = [
      makeApiKey("a", {}, () => 1000),
      makeApiKey("b", { status: "revoked" }, () => 0),
      makeApiKey("c", { status: "expired" }, () => 1000),
    ];
    const sum = totals(keys);
    expect(sum.active).toBe(1);
    expect(sum.tokens).toBe(60000);
    // 2 requests a day, for 1,000 tokens at 900 a request, over 30 days, for two keys.
    expect(sum.requests).toBe(120);
    expect(sum.cost).toBeCloseTo(0.12);
  });
});
