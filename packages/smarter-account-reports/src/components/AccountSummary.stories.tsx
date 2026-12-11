import type { Meta, StoryObj } from "@storybook/react-vite";

import { ownAccountSummary, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, summaryHandlers, usersHandlers } from "@/mocks/handlers";

import { AccountSummary } from "./AccountSummary";

/** The account summary: one row per account, with its users and its usage in a month. */
const meta = {
  title: "Account Reports/Account Summary",
  component: AccountSummary,
  args: { sessionContext },
  parameters: { msw: { handlers: [...summaryHandlers(), ...usersHandlers()] } },
} satisfies Meta<typeof AccountSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's summary of November: every account. */
export const Default: Story = {};

/** A member, who administers no account, sees none. */
export const Member: Story = {
  parameters: { msw: { handlers: [...summaryHandlers(ownAccountSummary), ...usersHandlers()] } },
};

/** The api fails. */
export const Failed: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
