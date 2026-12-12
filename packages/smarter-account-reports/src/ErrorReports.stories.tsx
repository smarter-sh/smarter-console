import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeErrors, noErrorCounts, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, errorsHandlers, handlers } from "@/mocks/handlers";

import { ErrorReports } from "./ErrorReports";

/** The Errors report: the requests that failed, and why. */
const meta = {
  title: "Account Reports/Errors",
  component: ErrorReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof ErrorReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view of every request. */
export const Default: Story = {};

/** A user's own requests, while the journal is off. */
export const JournalOff: Story = {
  parameters: {
    msw: {
      handlers: errorsHandlers(
        makeErrors({
          scope: "own",
          journalEnabled: false,
          totals: noErrorCounts,
          periods: [],
          commands: [],
          users: [],
          accounts: [],
        }),
        [],
      ),
    },
  },
};

/** The api fails. */
export const Failed: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
