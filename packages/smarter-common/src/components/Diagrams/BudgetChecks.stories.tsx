import type { Meta, StoryObj } from "@storybook/react-vite";

import { DIAGRAM_LOCATOR, diagramHandlers, stoppedBudgetChecks } from "../../mocks/diagrams";
import { sessionContext } from "../../mocks/example";
import { BudgetChecksDiagram } from "./BudgetChecks";

/** The budgets that a prompt must fit in, and which of them runs out first. */
const meta = {
  title: "Common/Diagrams/BudgetChecks",
  component: BudgetChecksDiagram,
  args: { sessionContext, recordLocator: DIAGRAM_LOCATOR },
  parameters: { msw: { handlers: diagramHandlers() } },
} satisfies Meta<typeof BudgetChecksDiagram>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A budget is used up, so no prompt gets through. */
export const Stopped: Story = {
  parameters: { msw: { handlers: diagramHandlers({ budgets: stoppedBudgetChecks }) } },
};
