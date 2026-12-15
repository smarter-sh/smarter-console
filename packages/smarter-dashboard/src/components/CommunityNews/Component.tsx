/**
 * CommunityNews: the dashboard's section of news of The Smarter Project.
 *
 * This component frames Latest Blog Posts, Latest Releases and Latest Runtime Activity in one
 * section, on the dark gradient of the dashboard's promotional cards, below the headline
 * "Activity in the Smarter Ecosystem". Each widget renders its own card, or nothing when it has no
 * news, and the section hides itself when none of them has any (its stylesheet's :has()), so a
 * platform without a blog or a Slack channel shows no empty frame.
 *
 * :param sessionContext: Session context used for authenticated requests.
 * :param blogPostsApiUrl: Endpoint of Latest Blog Posts.
 * :param blogAnnouncementsApiUrl: Endpoint of Latest Releases.
 * :param slackActivityApiUrl: Endpoint of Latest Runtime Activity.
 *
 * :example:
 *
 *     <CommunityNews sessionContext={sessionContext} blogPostsApiUrl="/api/web/dashboard/blog-posts/"
 *       blogAnnouncementsApiUrl="/api/web/dashboard/announcements/"
 *       slackActivityApiUrl="/api/web/dashboard/slack-activity/" />
 */
import { gettext, interpolateNodes } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import BlogPosts from "../BlogPosts/Component";
import SlackActivity from "../SlackActivity/Component";
import "./styles.css";

interface CommunityNewsProps {
  sessionContext: SessionContext;
  blogPostsApiUrl: string;
  blogAnnouncementsApiUrl: string;
  slackActivityApiUrl: string;
}

function CommunityNews({
  sessionContext,
  blogPostsApiUrl,
  blogAnnouncementsApiUrl,
  slackActivityApiUrl,
}: CommunityNewsProps) {
  return (
    <div className="row g-5 g-xl-10 community-news-row">
      <div className="col-12 mb-5 mb-xl-10">
        <section
          id="community-news"
          aria-labelledby="community-news-title"
          className="community-news"
          data-bs-theme="light"
        >
          <div className="community-news-header">
            <span className="community-news-eyebrow">
              <span className="community-news-pulse" aria-hidden="true"></span>
              {gettext("The Smarter Project")}
            </span>
            <h2 id="community-news-title" className="community-news-title">
              {/* Translators: a headline. %(span)s is its highlighted last words, translated separately. */}
              {interpolateNodes(gettext("Activity in the %(span)s"), {
                span: <span className="community-news-highlight">{gettext("Smarter Ecosystem")}</span>,
              })}
            </h2>
            <p className="community-news-lede">
              {gettext("New articles, releases and platform run-time activities, as they happen.")}
            </p>
          </div>
          <div className="row g-5 g-xl-8">
            <BlogPosts sessionContext={sessionContext} apiUrl={blogPostsApiUrl} kind="posts" />
            <BlogPosts sessionContext={sessionContext} apiUrl={blogAnnouncementsApiUrl} kind="announcements" />
            <SlackActivity sessionContext={sessionContext} apiUrl={slackActivityApiUrl} />
          </div>
        </section>
      </div>
    </div>
  );
}

export default CommunityNews;
