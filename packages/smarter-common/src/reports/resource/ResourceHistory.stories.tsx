import type { Meta, StoryObj } from "@storybook/react-vite";

import { sessionContext } from "../../mocks/example";
import { makeHistoryPage, resourceReportErrorHandlers, resourceReportHandlers } from "../../mocks/resourceReports";

import { ResourceHistory } from "./ResourceHistory";

/** The History tab of an LLMClient's, API key's, Custom Domain's, LLM tool's, Extension's or MCPClient's detail. */
const meta = {
  title: "Common/ResourceHistory",
  component: ResourceHistory,
  args: { sessionContext, kind: "llmclient", resourceId: "12" },
  parameters: { msw: { handlers: resourceReportHandlers("llmclient", undefined, makeHistoryPage("llmclient", 10)) } },
} satisfies Meta<typeof ResourceHistory>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The newest requests: one in five failed. */
export const Default: Story = {};

/** No requests yet. */
export const Empty: Story = {
  parameters: { msw: { handlers: resourceReportHandlers("llmclient", undefined, makeHistoryPage("llmclient", 0)) } },
};

/** The api fails. */
export const Error: Story = {
  parameters: { msw: { handlers: resourceReportErrorHandlers("llmclient") } },
};
