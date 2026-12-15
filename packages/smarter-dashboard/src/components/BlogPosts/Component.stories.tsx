import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";

import { appContext, sessionContext } from "@/mocks/fixtures";
import { blogAnnouncementsHandler, blogPostsHandler, dashboardErrorHandlers } from "@/mocks/handlers";

import BlogPosts from "@/components/BlogPosts/Component";

/** The newest posts of the blog: Latest Blog Posts, or Latest Releases. */
const meta = {
  title: "Dashboard/BlogPosts",
  component: BlogPosts,
  args: { sessionContext, apiUrl: appContext.blogPostsApiUrl, kind: "posts" },
  parameters: { msw: { handlers: [blogPostsHandler, blogAnnouncementsHandler] } },
  decorators: [
    (Story) => (
      <div className="row">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BlogPosts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LatestBlogPosts: Story = {};

export const LatestReleases: Story = {
  args: { apiUrl: appContext.blogAnnouncementsApiUrl, kind: "announcements" },
};

/** A blog that can't be read: no card at all. */
export const Empty: Story = {
  parameters: {
    msw: { handlers: [http.post(appContext.blogPostsApiUrl, () => HttpResponse.json({ posts: [], blogUrl: "" }))] },
  },
};

export const ApiError: Story = {
  parameters: { msw: { handlers: dashboardErrorHandlers } },
};
