/** The console, signed in and not, with its session answered by MSW. */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { createMemoryRouter } from "react-router";

import App from "@/App";
import { accountBelowDetail, ownAccountDetail, staffSession } from "@/mocks/fixtures";
import {
  accountEditorHandlers,
  doodleByDayHandler,
  newAccountsHandlers,
  newUsersHandlers,
  sessionErrorHandler,
  sessionHandler,
  userAccountsHandlers,
  userEditorHandlers,
  userSessionHandler,
  visitorSessionHandler,
} from "@/mocks/handlers";
import { routes } from "@/router";

function ConsoleAt({ path }: { path: string }) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return <App router={router} />;
}

const meta = {
  title: "Console/App",
  component: ConsoleAt,
  args: { path: "/" },
  parameters: { msw: { handlers: [userSessionHandler] } },
} satisfies Meta<typeof ConsoleAt>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {};

export const Visitor: Story = {
  parameters: { msw: { handlers: [visitorSessionHandler] } },
};

export const ServerUnreachable: Story = {
  parameters: { msw: { handlers: [sessionErrorHandler] } },
};

export const PageNotFound: Story = {
  args: { path: "/no-such-page/" },
};

/** The page of a doodle that the dashboard's Newest Doodles link to, for a visitor. */
export const Doodle: Story = {
  args: { path: "/doodles/2026-11-19/mx/" },
  parameters: { msw: { handlers: [visitorSessionHandler, doodleByDayHandler] } },
};

/** The page of a doodle that isn't available. */
export const DoodleNotAvailable: Story = {
  args: { path: "/doodles/2026-11-20/mx/" },
  parameters: { msw: { handlers: [visitorSessionHandler, doodleByDayHandler] } },
};

/** The Account page, for a staff user of the account and of the one above it. */
export const Account: Story = {
  args: { path: "/account/" },
  parameters: { msw: { handlers: [sessionHandler(staffSession), ...accountEditorHandlers()] } },
};

/** The Account page, for a staff user's own account, which they can't change. */
export const OwnAccount: Story = {
  args: { path: "/account/" },
  parameters: { msw: { handlers: [sessionHandler(staffSession), ...accountEditorHandlers(ownAccountDetail)] } },
};

/** The Account page, for an account under the staff user's own, to which they don't belong. */
export const AccountBelow: Story = {
  args: { path: "/account/" },
  parameters: { msw: { handlers: [sessionHandler(staffSession), ...accountEditorHandlers(accountBelowDetail)] } },
};

/** The Users page, for a staff user. */
export const Users: Story = {
  args: { path: "/account/users/" },
  parameters: { msw: { handlers: [sessionHandler(staffSession), ...userEditorHandlers()] } },
};

/** The Users page, for a superuser of two accounts, whom they can add to and remove from accounts. */
export const UsersSuperuser: Story = {
  args: { path: "/account/users/" },
  parameters: { msw: { handlers: [sessionHandler(staffSession), ...userAccountsHandlers()] } },
};

/** The Add New User page, for a staff user. */
export const AddUsers: Story = {
  args: { path: "/account/users/add/" },
  parameters: { msw: { handlers: [sessionHandler(staffSession), ...newUsersHandlers()] } },
};

/** The Add New Account page, for a staff user. */
export const AddAccounts: Story = {
  args: { path: "/account/add/" },
  parameters: { msw: { handlers: [sessionHandler(staffSession), ...newAccountsHandlers(), ...newUsersHandlers()] } },
};
