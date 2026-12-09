import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeUsageReport, ownedObjects, ownUsageReport, sessionContext } from "@/mocks/fixtures";
import { usageErrorHandlers, usageHandlers } from "@/mocks/handlers";

import Usage from "@/components/Usage/Component";

/** The Reports tab of a Proxy's detail: its requests, tokens, cost and errors, by period, user and API key. */
const meta = {
  title: "Proxy List/Usage",
  component: Usage,
  args: {
    sessionContext,
    object: ownedObjects[0],
    onRequery: () => {},
  },
  parameters: { msw: { handlers: usageHandlers() } },
} satisfies Meta<typeof Usage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An account admin's report: every user and API key of the account. */
export const Default: Story = {};

/** A user who sees only their own requests. */
export const OwnUsage: Story = {
  parameters: { msw: { handlers: usageHandlers(ownUsageReport) } },
};

/** A range without requests. */
export const NoRequests: Story = {
  parameters: {
    msw: {
      handlers: usageHandlers(
        makeUsageReport({
          totals: { requests: 0, errors: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0 },
          periods: makeUsageReport().periods.map((period) => ({ ...period, requests: 0, errors: 0, cost: 0 })),
          users: [],
          apiKeys: [],
        }),
      ),
    },
  },
};

/** The api refuses the query. */
export const Failed: Story = {
  parameters: { msw: { handlers: usageErrorHandlers } },
};
