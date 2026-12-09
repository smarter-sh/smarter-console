import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeObject, sessionContext } from "@/mocks/fixtures";
import { customDomainChoices, customDomainHandlers } from "@/mocks/handlers";

import CustomDomain from "@/components/CustomDomain/Component";

/** The Custom domain of a Proxy's Details: its owner chooses one of the account's CustomDomains, or none. */
const meta = {
  title: "Proxy List/CustomDomain",
  component: CustomDomain,
  args: {
    sessionContext,
    proxy: makeObject(1),
    onRequery: () => {},
  },
  parameters: { msw: { handlers: customDomainHandlers() } },
} satisfies Meta<typeof CustomDomain>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No custom domain yet. */
export const Default: Story = {};

/** Served on a domain that isn't verified yet. */
export const NotVerified: Story = {
  args: { proxy: makeObject(1, { customDomain: 8 }) },
};

/** A Proxy that the user doesn't own. */
export const NotYours: Story = {
  args: { proxy: makeObject(1, { customDomain: 7 }) },
  parameters: { msw: { handlers: customDomainHandlers({ ...customDomainChoices, canChange: false }) } },
};

/** An account without custom domains. */
export const NoDomains: Story = {
  parameters: { msw: { handlers: customDomainHandlers({ canChange: true, customDomains: [] }) } },
};
