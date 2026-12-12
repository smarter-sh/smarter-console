import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeBudgetHistory, sessionContext } from "@/mocks/fixtures";
import { budgetHistoryHandlers, errorHandlers, handlers } from "@/mocks/handlers";

import { BudgetReports } from "./BudgetReports";

/** The Budgets reports: every budget that is attached to a resource, and one's past billing periods. */
const meta = {
  title: "Account Reports/Budgets",
  component: BudgetReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof BudgetReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view, with a budget that locks a user. */
export const Default: Story = {};

/** One budget's past billing periods. */
export const Budget: Story = {
  args: { choice: "1", onChoose: () => undefined },
};

/** No budgets. */
export const Empty: Story = {
  parameters: {
    msw: {
      handlers: budgetHistoryHandlers(
        makeBudgetHistory({
          scope: "own",
          budgets: [],
          totals: { attached: 0, overNow: 0, locked: 0, withOverruns: 0 },
        }),
      ),
    },
  },
};

/** The api fails. */
export const Failed: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
