import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { toolConfirmation } from "@/mocks/fixtures";
import ToolConfirmation from "@/components/ToolConfirmation/Component";

/** An MCP tool call that waits for the user to allow or deny it. */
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
