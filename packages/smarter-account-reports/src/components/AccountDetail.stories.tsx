import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeAccountDetail, sessionContext } from "@/mocks/fixtures";
import { accountDetailHandlers, errorHandlers } from "@/mocks/handlers";

import { AccountDetail } from "./AccountDetail";

/** An account's detail: its attributes, figures, usage by month, resources and recent activity. */
const meta = {
  title: "Account Reports/Account Detail",
  component: AccountDetail,
  args: { sessionContext, accountId: 1 },
  parameters: { msw: { handlers: accountDetailHandlers() } },
} satisfies Meta<typeof AccountDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view of an account, over the autumn. */
export const Default: Story = {};

/** The journal isn't written, so there is no recent activity. */
export const JournalOff: Story = {
  parameters: { msw: { handlers: accountDetailHandlers(makeAccountDetail({ activity: [], journalEnabled: false })) } },
};

/** The account isn't one that the user may see. */
export const NotFound: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
