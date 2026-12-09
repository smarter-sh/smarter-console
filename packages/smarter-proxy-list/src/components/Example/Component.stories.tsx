import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeObject, sessionContext } from "@/mocks/fixtures";

import Example from "@/components/Example/Component";

/** The Example tab of a Proxy's detail: a curl command that calls the provider's api through the Proxy. */
const meta = {
  title: "Proxy List/Example",
  component: Example,
  args: {
    sessionContext,
    object: makeObject(1, { allowedPaths: ["chat/completions", "models"] }),
    onRequery: () => {},
  },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An OpenAI Proxy. */
export const Default: Story = {};

/** An Anthropic Proxy, on its custom domain. */
export const Anthropic: Story = {
  args: {
    object: makeObject(2, {
      upstreamUrl: "https://api.anthropic.com/",
      providerDefaultModel: "claude-haiku-5-5",
      authHeader: "x-api-key",
      authScheme: "",
      allowedPaths: ["v1/messages", "v1/models"],
      customUrl: "https://anthropic.llm.example.com/",
    }),
  },
};
