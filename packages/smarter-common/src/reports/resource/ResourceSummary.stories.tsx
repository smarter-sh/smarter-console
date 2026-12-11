import type { Meta, StoryObj } from "@storybook/react-vite";

import { sessionContext } from "../../mocks/example";
import { resourceReportErrorHandlers, resourceReportHandlers } from "../../mocks/resourceReports";

import { ResourceSummary, ResourceSummaryButton } from "./ResourceSummary";

/** The usage summary of a kind of resource: every one that the user may read, the unused ones too. */
const meta = {
  title: "Common/ResourceSummary",
  component: ResourceSummary,
  args: { sessionContext, kind: "llmclient", title: "LLMClient usage" },
  parameters: { msw: { handlers: resourceReportHandlers("llmclient") } },
} satisfies Meta<typeof ResourceSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every LLMClient's usage over the last 12 months. */
export const Default: Story = {};

/** The list's toolbar button, which opens the summary in a dialog. */
export const Button: Story = {
  render: (args) => <ResourceSummaryButton {...args} />,
};

/** The api fails. */
export const Error: Story = {
  parameters: { msw: { handlers: resourceReportErrorHandlers("llmclient") } },
};
