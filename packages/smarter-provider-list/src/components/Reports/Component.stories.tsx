import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  makeBilling,
  makeUsageReport,
  ownedObjects,
  ownUsageReport,
  sessionContext,
  superuserUsageReport,
} from "@/mocks/fixtures";
import { usageErrorHandlers, usageHandlers } from "@/mocks/handlers";

import Reports from "@/components/Reports/Component";

/** The Reports tab of a Provider's detail: the calls, tokens and cost of its use, and, for a superuser, its billing. */
const meta = {
  title: "Provider List/Reports",
  component: Reports,
  args: {
    sessionContext,
    object: ownedObjects[0],
    onRequery: () => {},
  },
  parameters: { msw: { handlers: usageHandlers() } },
} satisfies Meta<typeof Reports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An account admin's report: every user and API key of the account. */
export const Default: Story = {};

/** A superuser: every account's calls, and the provider's billing. */
export const Superuser: Story = {
  parameters: { msw: { handlers: usageHandlers(superuserUsageReport) } },
};

/** A superuser, for a provider without the Secret that holds its admin API key. */
export const BillingNotConfigured: Story = {
  parameters: {
    msw: {
      handlers: usageHandlers(
        makeUsageReport({
          scope: "all",
          billing: makeBilling({
            status: "not_configured",
            fetchedAt: null,
            billedCost: 0,
            unrecordedCost: 0,
            days: [],
            lineItems: [],
            projects: [],
            apiKeys: [],
          }),
        }),
      ),
    },
  },
};

/** A user who sees only their own calls. */
export const OwnUsage: Story = {
  parameters: { msw: { handlers: usageHandlers(ownUsageReport) } },
};

/** A range without calls. */
export const NoCalls: Story = {
  parameters: {
    msw: {
      handlers: usageHandlers(
        makeUsageReport({
          totals: { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0, unpricedRequests: 0 },
          periods: makeUsageReport().periods.map((period) => ({ ...period, requests: 0, cost: 0 })),
          users: [],
          apiKeys: [],
          sources: [],
        }),
      ),
    },
  },
};

/** The api refuses the query. */
export const Failed: Story = {
  parameters: { msw: { handlers: usageErrorHandlers } },
};
