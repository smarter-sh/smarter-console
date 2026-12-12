import { footingProblems, tableCsv } from "@smarter/common/reports";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeBudgetHistory, makeBudgetRow, sessionContext } from "@/mocks/fixtures";
import { budgetHistoryHandlers, errorHandlers, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { BudgetReports } from "./BudgetReports";
import {
  budgetChartRows,
  budgetPeriodName,
  budgetPeriodsTable,
  budgetsTable,
  budgetStatus,
  resourceKindName,
} from "./lib/budgets";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

beforeEach(() => {
  server.use(...handlers());
});

describe("the budgets' tables", () => {
  it("write each amount in its budget's unit, and add none of them up", () => {
    const report = makeBudgetHistory();
    const table = budgetsTable(report);
    expect(footingProblems([table])).toEqual([]);
    expect(table.rows.map((row) => row[5].text)).toEqual(["$10.00", "40,000 tokens", "—"]);
    expect(table.rows.map((row) => row[7].text)).toEqual(["125%", "30%", "—"]);
    expect(table.rows.map((row) => row[10].text)).toEqual(["2 of 3", "0 of 2", "0 of 1"]);
    expect(table.rows.map((row) => row[1].text)).toEqual(["ada", "production_backend", "(deleted)"]);
    expect(table.rows.map((row) => row[2].text)).toEqual(["User", "API key", "LLMClient"]);
    expect(tableCsv(table).split("\n").at(-2)).toBe("total,3,,,,,,,,,,");
  });

  it("name every status, the most urgent that applies", () => {
    const row = makeBudgetRow();
    expect(budgetStatus(row)).toBe("locked");
    expect(budgetStatus({ ...row, isLocked: false })).toBe("over");
    const under = { ...row, isLocked: false, isOver: false };
    expect(budgetStatus(under)).toBe("ok");
    expect(budgetStatus({ ...under, isActive: false })).toBe("inactive");
    expect(budgetStatus({ ...under, isActive: false, isExpired: true })).toBe("expired");
    expect(resourceKindName("Account")).toBe("Account");
  });

  it("name a billing period of each length, in UTC", () => {
    const names = (period: "hour" | "day" | "week" | "month", start: string) => {
      const row = makeBudgetRow({ period, periods: [{ start, actual: 1, percent: 10, isOver: false }] });
      expect(budgetPeriodsTable(row).rows[0][0].text).toBe(budgetChartRows(row)[0].name);
      return [budgetPeriodName(period), budgetChartRows(row)[0].label, budgetChartRows(row)[0].name];
    };
    expect(names("month", "2026-12-01T00:00:00Z")).toEqual(["Monthly", "Dec 2026", "December 2026"]);
    expect(names("week", "2026-12-07T00:00:00Z")).toEqual(["Weekly", "Dec 7", "Dec 7 – Dec 13, 2026"]);
    expect(names("day", "2026-12-11T00:00:00Z")).toEqual(["Daily", "Dec 11", "Dec 11, 2026"]);
    const [hourly, label] = names("hour", "2026-12-11T14:00:00Z");
    expect(hourly).toBe("Hourly");
    expect(label).toMatch(/^Dec 11, 2:00\sPM$/);
  });

  it("add up a budget's periods, in USD or in tokens", () => {
    const [cost, tokens] = makeBudgetHistory().budgets;
    expect(tableCsv(budgetPeriodsTable(cost)).split("\n").at(-2)).toBe("total,27.5,,");
    expect(tableCsv(budgetPeriodsTable(tokens)).split("\n").at(-2)).toBe("total,20000,,");
  });
});

describe("BudgetReports", () => {
  it("shows every budget, opens one's history, and returns", async () => {
    const user = userEvent.setup();
    render(<BudgetReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("article", { name: "Budgets" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Over a limit now" })).toHaveTextContent("1");
    await user.click(screen.getByRole("button", { name: "monthly_ten_dollars" }));
    expect(screen.getByRole("article", { name: "monthly_ten_dollars · ada" })).toBeInTheDocument();
    expect(screen.getByText("$12.50 of $10.00 (125%)")).toBeInTheDocument();
    expect(screen.getByText("$27.50 of $100.00 (27.5%)")).toBeInTheDocument();
    expect(screen.getByText("Block")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /December 2026.*125%.*Over the limit/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the budgets/ }));
    expect(screen.getByRole("article", { name: "Budgets" })).toBeInTheDocument();
  });

  it("shows a budget without a periodic limit, and what an hourly one's history leaves out", async () => {
    render(<BudgetReports sessionContext={sessionContext} choice="3" onChoose={() => undefined} />);
    expect(await screen.findByRole("article", { name: "total_only · (deleted)" })).toBeInTheDocument();
    expect(screen.getByText(/An hourly budget's periods are this month's/)).toBeInTheDocument();
    expect(screen.queryByText("This period")).not.toBeInTheDocument();
    expect(screen.getByText("Off")).toBeInTheDocument();
  });

  it("shows a budget in tokens that only warns, and that expires", async () => {
    const row = { ...makeBudgetHistory().budgets[1], expiresAt: "2027-01-01T00:00:00Z" };
    server.use(...budgetHistoryHandlers(makeBudgetHistory({ budgets: [row] })));
    render(<BudgetReports sessionContext={sessionContext} choice="2" onChoose={() => undefined} />);
    expect(await screen.findByText("12,000 tokens of 40,000 tokens (30%)")).toBeInTheDocument();
    expect(screen.getByText("Warn")).toBeInTheDocument();
    expect(screen.queryByText("In total")).not.toBeInTheDocument();
  });

  it("says that a budget isn't there, and returns", async () => {
    const onChoose = vi.fn();
    render(<BudgetReports sessionContext={sessionContext} choice="99" onChoose={onChoose} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("No such budget");
    await userEvent.setup().click(screen.getByRole("button", { name: /Back to the budgets/ }));
    expect(onChoose).toHaveBeenCalledWith(null);
  });

  it("says that a user sees only their own, and the api's error", async () => {
    const totals = { attached: 0, overNow: 0, locked: 0, withOverruns: 0 };
    server.use(...budgetHistoryHandlers({ scope: "own", budgets: [], totals }));
    const { unmount } = render(<BudgetReports sessionContext={sessionContext} />);
    expect(await screen.findByText("You see only your own budgets.")).toBeInTheDocument();
    expect(screen.getByText("No resource that you may see has a budget.")).toBeInTheDocument();
    unmount();
    server.use(...errorHandlers);
    render(<BudgetReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
