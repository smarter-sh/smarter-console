import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeObject, ownedObjects, sessionContext } from "@/mocks/fixtures";
import { actionHandlers, pinsHandlers } from "@/mocks/handlers";

import DetailView from "@/components/DetailView/Component";

/** The Details tab of an MCPClient's detail, which opens when a row of the list is chosen. */
const meta = {
  title: "MCPClient List/DetailView",
  component: DetailView,
  args: {
    sessionContext,
    object: ownedObjects[0],
    onRequery: () => {},
  },
  parameters: { msw: { handlers: [...actionHandlers, ...pinsHandlers()] } },
} satisfies Meta<typeof DetailView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** An inactive MCPClient whose last connection failed, without authentication, and limited to some tools. */
export const ConnectionError: Story = {
  args: {
    object: makeObject(9, {
      name: "flaky_server",
      isActive: false,
      status: "error",
      authType: "none",
      headers: { "X-Client": "smarter" },
      allowedTools: ["search_*"],
      allowedResources: ["docs://*"],
      lastError: "Connection refused",
      pinTools: false,
    }),
  },
};

/** An oauth2 MCPClient that Smarter authorized at its MCP server's authorization server. */
export const OAuthAuthorized: Story = {
  args: {
    object: makeObject(10, {
      name: "linear",
      endpointUrl: "https://mcp.example.com/mcp",
      authType: "oauth2",
      credentials: "linear_mcp_access_token",
      authorizeUrl: "/mcpclient/mcpclients/hashed10/authorize/",
      oauth: {
        config: { scope: "read", clientId: null, clientSecret: null },
        server: {
          resource: "https://mcp.example.com/mcp",
          issuer: "https://auth.example.com/",
          authorizationEndpoint: "https://auth.example.com/authorize",
          tokenEndpoint: "https://auth.example.com/token",
          scope: "read",
          clientId: "smarter",
          clientSecret: null,
          tokenEndpointAuthMethod: "none",
          issParameterSupported: false,
        },
      },
    }),
  },
};

/** An oauth2 MCPClient that Smarter has yet to authorize. */
export const OAuthNotAuthorized: Story = {
  args: {
    object: makeObject(11, {
      authType: "oauth2",
      authorizeUrl: "/mcpclient/mcpclients/hashed11/authorize/",
    }),
  },
};

/** An MCPClient whose definitions were all decided. */
export const NothingPending: Story = {
  parameters: { msw: { handlers: [...actionHandlers, ...pinsHandlers([])] } },
};
