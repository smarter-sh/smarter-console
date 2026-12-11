import type { Meta, StoryObj } from "@storybook/react-vite";

import { ownUsersReport, sessionContext } from "@/mocks/fixtures";
import { detailHandlers, errorHandlers, handlers, usersHandlers } from "@/mocks/handlers";

import { AccountReports } from "./App";

/** The Users reports: the user list, banded by account, and a user's detail. */
const meta = {
  title: "Account Reports/Users",
  component: AccountReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof AccountReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's user list: every account, banded. */
export const Default: Story = {};

/** A user's detail: their usage by month, and the resources that they own. */
export const Detail: Story = {
  args: { userProfileId: 7, onSelectUser: () => undefined },
};

/** A member, who sees only themselves. */
export const Yourself: Story = {
  parameters: { msw: { handlers: [...usersHandlers(ownUsersReport), ...detailHandlers()] } },
};

/** The apis fail. */
export const Failed: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
