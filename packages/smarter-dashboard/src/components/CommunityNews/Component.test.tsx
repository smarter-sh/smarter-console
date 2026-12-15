import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { appContext, sessionContext } from "@/mocks/fixtures";
import { blogAnnouncementsHandler, blogPostsHandler, slackActivityHandler } from "@/mocks/handlers";
import { server } from "@test/server";

import CommunityNews from "@/components/CommunityNews/Component";

function renderCommunityNews() {
  return render(
    <CommunityNews
      sessionContext={sessionContext}
      blogPostsApiUrl={appContext.blogPostsApiUrl}
      blogAnnouncementsApiUrl={appContext.blogAnnouncementsApiUrl}
      slackActivityApiUrl={appContext.slackActivityApiUrl}
    />,
  );
}

describe("CommunityNews", () => {
  it("frames the three widgets below its headline", async () => {
    server.use(blogPostsHandler, blogAnnouncementsHandler, slackActivityHandler);
    renderCommunityNews();
    const section = screen.getByRole("region", { name: "Activity in the Smarter Ecosystem" });
    expect(within(section).getByRole("heading", { level: 2 })).toHaveTextContent("Activity in the Smarter Ecosystem");
    expect(section).toHaveTextContent("The Smarter Project");
    for (const name of ["Latest Blog Posts", "Latest Releases", "Latest Runtime Activity"]) {
      expect(await within(section).findByRole("region", { name })).toBeInTheDocument();
    }
  });
});
