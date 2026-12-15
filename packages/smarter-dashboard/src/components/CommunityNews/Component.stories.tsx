import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";

import { appContext, sessionContext } from "@/mocks/fixtures";
import { blogAnnouncementsHandler, blogPostsHandler, slackActivityHandler } from "@/mocks/handlers";

import CommunityNews from "@/components/CommunityNews/Component";

/** Activity in the Smarter Ecosystem: Latest Blog Posts, Latest Releases and Latest Runtime Activity, in one section. */
const meta = {
  title: "Dashboard/CommunityNews",
  component: CommunityNews,
  args: {
    sessionContext,
    blogPostsApiUrl: appContext.blogPostsApiUrl,
    blogAnnouncementsApiUrl: appContext.blogAnnouncementsApiUrl,
    slackActivityApiUrl: appContext.slackActivityApiUrl,
  },
  parameters: { msw: { handlers: [blogPostsHandler, blogAnnouncementsHandler, slackActivityHandler] } },
} satisfies Meta<typeof CommunityNews>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A platform without a Slack channel: the blog's two widgets. */
export const WithoutSlack: Story = {
  parameters: {
    msw: {
      handlers: [
        blogPostsHandler,
        blogAnnouncementsHandler,
        http.post(appContext.slackActivityApiUrl, () => HttpResponse.json({ messages: [], channel: "", slackUrl: "" })),
      ],
    },
  },
};
