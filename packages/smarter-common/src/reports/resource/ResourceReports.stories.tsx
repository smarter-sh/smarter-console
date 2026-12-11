import type { Meta, StoryObj } from "@storybook/react-vite";

import { sessionContext } from "../../mocks/example";
import {
  makeOwnResourceUsageReport,
  makeResourceUsageReport,
  resourceReportErrorHandlers,
  resourceReportHandlers,
} from "../../mocks/resourceReports";

import { ResourceReports } from "./ResourceReports";

/**
 * The Reports tab of an LLMClient's, API key's, Custom Domain's, LLM tool's, Extension's or MCPClient's detail: its
 * requests, calls, tokens and cost, by period, and by each breakdown that applies to its kind.
 */
const meta = {
  title: "Common/ResourceReports",
  component: ResourceReports,
  args: { sessionContext, kind: "llmclient", resourceId: "12" },
  parameters: { msw: { handlers: resourceReportHandlers("llmclient") } },
} satisfies Meta<typeof ResourceReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An LLMClient, as an account admin sees it: every user and API key of the account, and every breakdown. */
export const LLMClient: Story = {};

/** A superuser: every account's requests. */
export const Superuser: Story = {
  parameters: {
    msw: { handlers: resourceReportHandlers("llmclient", makeResourceUsageReport("llmclient", { scope: "all" })) },
  },
};

/** A user who sees only their own requests: no report by user or account. */
export const OwnRequestsOnly: Story = {
  parameters: { msw: { handlers: resourceReportHandlers("llmclient", makeOwnResourceUsageReport("llmclient")) } },
};

/** A plugin: a tool's reports, which have no breakdown by tool or command. */
export const Plugin: Story = {
  args: { kind: "llmtool", resourceId: "5" },
  parameters: { msw: { handlers: resourceReportHandlers("llmtool") } },
};

/** An API key: what it called, with no breakdown by user, API key or account. */
export const ApiKey: Story = {
  args: { kind: "apikey", resourceId: "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b" },
  parameters: { msw: { handlers: resourceReportHandlers("apikey") } },
};

/** The api fails. */
export const Error: Story = {
  parameters: { msw: { handlers: resourceReportErrorHandlers("llmclient") } },
};
