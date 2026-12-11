import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeSuperuserReport, makeUsageReport, ownUsageReport, sessionContext } from "@/mocks/fixtures";
import { handlers, historyErrorHandlers, usageErrorHandlers } from "@/mocks/handlers";

import { CliReports } from "./App";

/** The CLI Activity page: the cli's usage reports, and its history. */
const meta = {
  title: "CLI Reports/Page",
  component: CliReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof CliReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An account admin's reports: every user and API key of the account. */
export const Default: Story = {};

/** A superuser's reports: every account's commands. */
export const Superuser: Story = {
  parameters: { msw: { handlers: handlers(makeSuperuserReport()) } },
};

/** A user who sees only their own commands. */
export const OwnCommands: Story = {
  parameters: { msw: { handlers: handlers(ownUsageReport) } },
};

/** A range without commands. */
export const NoCommands: Story = {
  parameters: {
    msw: {
      handlers: handlers(
        makeUsageReport({
          totals: { requests: 0, errors: 0, users: 0, apiKeys: 0, accounts: 0, anonymous: 0 },
          periods: [],
          commands: [],
          kinds: [],
          users: [],
          apiKeys: [],
          statuses: [],
          failures: [],
          resources: [],
        }),
      ),
    },
  },
};

/** The apis fail. */
export const Failed: Story = {
  parameters: { msw: { handlers: [...usageErrorHandlers, ...historyErrorHandlers] } },
};
