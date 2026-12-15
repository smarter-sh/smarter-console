import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";

import { appContext, sessionContext } from "@/mocks/fixtures";
import { dashboardErrorHandlers, slackActivityHandler } from "@/mocks/handlers";

import SlackActivity from "@/components/SlackActivity/Component";

/** Latest Runtime Activity: the newest messages of The Smarter Project's Slack channel. */
const meta = {
  title: "Dashboard/SlackActivity",
  component: SlackActivity,
  args: { sessionContext, apiUrl: appContext.slackActivityApiUrl },
  parameters: { msw: { handlers: [slackActivityHandler] } },
  decorators: [
    (Story) => (
      <div className="row">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SlackActivity>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A platform without a Slack channel: no card at all. */
export const Empty: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post(appContext.slackActivityApiUrl, () => HttpResponse.json({ messages: [], channel: "", slackUrl: "" })),
      ],
    },
  },
};

export const ApiError: Story = {
  parameters: { msw: { handlers: dashboardErrorHandlers } },
};
