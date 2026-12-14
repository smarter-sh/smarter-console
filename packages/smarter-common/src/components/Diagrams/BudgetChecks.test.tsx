import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import {
  budgetChecks,
  daysFromNow,
  DIAGRAM_LOCATOR,
  diagramErrorHandlers,
  diagramHandlers,
  makeBudgetCheck,
  makeGauge,
  stoppedBudgetChecks,
} from "../../mocks/diagrams";
import { sessionContext } from "../../mocks/example";
import { BudgetChecksDiagram } from "./BudgetChecks";
import type { BudgetChecks, BudgetGauge } from "./contract.gen";

async function openBudgets(budgets: BudgetChecks = budgetChecks) {
  server.use(...diagramHandlers({ budgets }));
  render(<BudgetChecksDiagram sessionContext={sessionContext} recordLocator={DIAGRAM_LOCATOR} />);
  await screen.findByRole("list", { name: "The budgets that a prompt must fit in" });
}

const budgetList = () => within(screen.getByRole("list", { name: "The budgets that a prompt must fit in" }));

/** Budgets of the LLMClient alone, with one gauge. */
function withGauge(overrides: Partial<BudgetGauge>): BudgetChecks {
  return {
    ...budgetChecks,
    hasOtherPayer: false,
    checks: [makeBudgetCheck("llmclient", { name: "stackademy_sql", gauges: [makeGauge("daily", overrides)] })],
    tools: [],
    first: null,
  };
}

describe("BudgetChecksDiagram", () => {
  it("shows each budget that a prompt must fit in, and which runs out first", async () => {
    await openBudgets();
    const items = budgetList()
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(items).toHaveLength(4);
    expect(items[0]).toContain("You can't see whether it has a budget");
    expect(items[1]).toContain("$3.20 of $5.00 per day");
    expect(items[1]).toContain("64% used");
    expect(items[1]).toContain("Stops prompts when it is used up. It renews in about 12 hours.");
    expect(items[2]).toContain("Only warns, and never stops anything");
    expect(items[3]).toContain("Runs out first");
    expect(items[3]).toContain("850K tokens of 1M tokens in total");
    expect(items[3]).toContain("At this pace, used up in 3 days");
    expect(screen.getByRole("status")).toHaveTextContent(
      "At this pace, school_total, of Stackademy, is used up first, in 3 days, and stops them.",
    );
    expect(budgetList().getByRole("meter", { name: "chat_daily" })).toHaveAttribute("aria-valuetext", "64%");
    expect(budgetList().getAllByTitle("A warning is sent at 80%")).toHaveLength(3);

    const tools = within(screen.getByRole("list", { name: "Tools with a budget of their own" }));
    expect(tools.getByText("weather_monthly")).toBeInTheDocument();
    expect(tools.getByText("$3.20 of $5.00 per month")).toBeInTheDocument();
  });

  it("shows the budgets of the prompts that the owner pays for", async () => {
    await openBudgets();
    const user = userEvent.setup();
    await user.click(screen.getByRole("radio", { name: "Everyone's, once it is deployed" }));
    expect(await budgetList().findByText("Grace Hopper")).toBeInTheDocument();
    expect(budgetList().getByText("Each API key can have a budget of its own")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "none of the budgets that you can see runs out before it renews",
    );
    expect(screen.queryByText("Tools with a budget of their own")).not.toBeInTheDocument();
  });

  it("says that no prompt gets through, and what people are told", async () => {
    await openBudgets(stoppedBudgetChecks);
    expect(screen.getByRole("status")).toHaveTextContent(
      "No prompt gets through now: a budget of LLMClient stackademy_sql is used up.",
    );
    expect(screen.getByRole("status")).toHaveTextContent("They see: “The class has used today's budget.”");
    expect(budgetList().getByText("Stops prompts now")).toBeInTheDocument();
    expect(budgetList().getByText(/Used up\. It renews/)).toBeInTheDocument();
    expect(budgetList().getByRole("meter")).toHaveAttribute("aria-valuetext", "102%");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  it("says that a budget that the user can't see stops prompts", async () => {
    await openBudgets({
      ...stoppedBudgetChecks,
      checks: [makeBudgetCheck("provider", { isHidden: true, stoppedMessage: "Over budget." })],
      first: { check: 0, gauge: null },
    });
    expect(screen.getByRole("status")).toHaveTextContent("a budget of Provider is used up.");
  });

  it.each([
    ["user", "the person who pays"],
    ["account", "an account that you can't see"],
  ] as const)("doesn't name a %s that the user can't see", async (role, words) => {
    await openBudgets({
      ...stoppedBudgetChecks,
      checks: [makeBudgetCheck(role, { isHidden: true, stoppedMessage: "Over budget." })],
      first: { check: 0, gauge: null },
    });
    expect(screen.getByRole("status")).toHaveTextContent(`a budget of ${words} is used up.`);
  });

  it("says what a limit on the total does, when it is used up", async () => {
    const total = { period: null, renewsAt: null };
    await openBudgets(withGauge({ ...total, percent: 100, actual: 5 }));
    expect(budgetList().getByText("Used up, until someone raises the limit")).toBeInTheDocument();
  });

  it("says that a limit on the total stops prompts, without a pace", async () => {
    await openBudgets(withGauge({ period: null, renewsAt: null, warningPercent: 0 }));
    expect(screen.getByRole("status")).toHaveTextContent("none of these budgets runs out before it renews");
    expect(budgetList().getByText("Stops prompts when it is used up")).toBeInTheDocument();
    expect(budgetList().queryByTitle(/A warning is sent/)).not.toBeInTheDocument();
  });

  it("says that nothing limits the cost, when no budget stops prompts", async () => {
    await openBudgets(withGauge({ isWarnOnly: true, percent: 120, stopsAt: daysFromNow(0) }));
    expect(screen.getByRole("status")).toHaveTextContent("Nothing limits what these prompts cost");
  });

  it("doesn't say so when there may be a budget that the user can't see", async () => {
    await openBudgets({
      ...withGauge({}),
      checks: [makeBudgetCheck("proxy", { name: "openai_proxy" }), makeBudgetCheck("account", { isHidden: true })],
    });
    expect(screen.getByRole("status")).toHaveTextContent("None of the budgets that you can see stops them.");
    expect(budgetList().getByText("No budget")).toBeInTheDocument();
  });

  it("says why it can't be shown", async () => {
    server.use(...diagramErrorHandlers);
    render(<BudgetChecksDiagram sessionContext={sessionContext} recordLocator={DIAGRAM_LOCATOR} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Not found.");
  });
});
