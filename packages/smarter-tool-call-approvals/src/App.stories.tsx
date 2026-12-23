import type { Meta, StoryObj } from "@storybook/react-vite";

import { makePage, sessionContext } from "@/mocks/fixtures";
import { decideConflictHandlers, handlers, listErrorHandlers, listHandlers } from "@/mocks/handlers";

import { ToolCallApprovals } from "./App";

/** The Approvals page: the tool calls that wait for an approver, and those decided before. */
const meta = {
  title: "Tool Call Approvals/Page",
  component: ToolCallApprovals,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof ToolCallApprovals>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A request that waits for the user, and two decided before. */
export const Default: Story = {};

/** Nothing waits. */
export const NothingWaits: Story = {
  parameters: { msw: { handlers: handlers(makePage([])) } },
};

/** The backend refuses a decision: the request expired meanwhile. */
export const DecisionRefused: Story = {
  parameters: { msw: { handlers: [...listHandlers(), ...decideConflictHandlers] } },
};

/** The list fails to load. */
export const Failed: Story = {
  parameters: { msw: { handlers: listErrorHandlers } },
};
