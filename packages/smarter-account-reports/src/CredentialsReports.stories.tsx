import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeCredential, makeCredentials, sessionContext } from "@/mocks/fixtures";
import { credentialsHandlers, errorHandlers, handlers } from "@/mocks/handlers";

import { CredentialsReports } from "./CredentialsReports";

/** The Credentials report: the Secrets and API keys, those that need attention first. */
const meta = {
  title: "Account Reports/Credentials",
  component: CredentialsReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof CredentialsReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view, with an expired Secret and a key that was never used. */
export const Default: Story = {};

/** A user's own. */
export const Yourself: Story = {
  parameters: {
    msw: {
      handlers: credentialsHandlers(
        makeCredentials({
          scope: "own",
          credentials: [makeCredential()],
          totals: { secrets: 0, apiKeys: 1, expired: 0, expiring: 0, inactive: 0, neverUsed: 0, idle: 0, ok: 1 },
        }),
      ),
    },
  },
};

/** The api fails. */
export const Failed: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
