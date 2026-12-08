import type { Meta, StoryObj } from "@storybook/react-vite";

import { sessionContext } from "../../mocks/example";
import { API_KEY_SCOPE, apiKeyErrorHandlers, apiKeyHandlers, apiKeyList, apiKeys } from "../../mocks/apiKeys";
import ApiKeyManager from "./Component";

/**
 * Issues, browses and governs Smarter API keys: a Proxy's API Keys tab, and an API key's Usage & Budgets tab. Each
 * key shows its usage over the last 30 days and the budgets attached to it.
 */
const meta = {
  title: "Common/ApiKeyManager",
  component: ApiKeyManager,
  args: {
    sessionContext,
    filter: { scope: API_KEY_SCOPE },
    quickStart: (token: string) =>
      `from openai import OpenAI\n\nclient = OpenAI(base_url="https://platform.example.com/api/v1/proxy/openai/", api_key="${token}")`,
  },
  parameters: { msw: { handlers: apiKeyHandlers() } },
} satisfies Meta<typeof ApiKeyManager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A Proxy's keys: in use with a budget, over budget, revoked, and another user's. */
export const Default: Story = {};

/** One key's usage and budgets, as an API key's Usage & Budgets tab shows them. */
export const OneKey: Story = {
  args: { filter: { keyId: apiKeys[0].keyId }, allowCreate: false },
  parameters: { msw: { handlers: apiKeyHandlers({ ...apiKeyList, objects: [apiKeys[0]] }) } },
};

/** No keys yet. */
export const Empty: Story = {
  args: { emptyText: "This Proxy has no API keys." },
  parameters: { msw: { handlers: apiKeyHandlers({ ...apiKeyList, objects: [] }) } },
};

/** The key manager's api fails. */
export const LoadError: Story = {
  parameters: { msw: { handlers: apiKeyErrorHandlers } },
};
