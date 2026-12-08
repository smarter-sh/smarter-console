import type { Meta, StoryObj } from "@storybook/react-vite";

import { PROXIES_API_URL, sessionContext } from "@/mocks/fixtures";
import { passthroughErrorHandlers, passthroughHandlers } from "@/mocks/handlers";

import Prompt from "@/components/Prompt/Component";

/** Send a provider's native request through a Smarter Proxy, and see its response. */
const meta = {
  title: "Prompt Passthrough/Prompt",
  component: Prompt,
  args: { sessionContext, defaultTemplateId: 1, proxiesApiUrl: PROXIES_API_URL },
  parameters: { layout: "fullscreen", msw: { handlers: passthroughHandlers } },
} satisfies Meta<typeof Prompt>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The Proxy refuses the request. */
export const ProxyError: Story = {
  parameters: { msw: { handlers: passthroughErrorHandlers } },
};
