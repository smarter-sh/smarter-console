import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { approvalConfirmation, toolConfirmation } from "@/mocks/fixtures";
import ToolConfirmation from "@/components/ToolConfirmation/Component";

/** A tool call that waits for the user to allow or deny it, or for one of the LLMClient's approvers. */
const meta = {
  title: "Smarter Chat/ToolConfirmation",
  component: ToolConfirmation,
  args: { confirmation: toolConfirmation, onDecision: fn() },
} satisfies Meta<typeof ToolConfirmation>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A call with the arguments that the LLM chose. */
export const Default: Story = {};

export const WithoutArguments: Story = {
  args: { confirmation: { ...toolConfirmation, tool: "list_issues", arguments: {} } },
};

export const Disabled: Story = {
  args: { disabled: true },
};

/** A call that waits for one of the LLMClient's approvers, which the person may only cancel. */
export const WaitsForApprover: Story = {
  args: { confirmation: approvalConfirmation },
};
