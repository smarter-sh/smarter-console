/**
 * BlogPosts dashboard widget: Latest Blog Posts, or Latest Releases.
 *
 * This component renders the newest posts of the platform's blog, blog.smarter.sh: with
 * ``kind="posts"``, its newest posts that aren't announcements; with ``kind="announcements"``, its
 * newest announcements. Each post links to the post, in a new tab: a calendar tile of its date, its
 * title, its date, a "New" badge if it is less than a week old, and the beginning of its text. The
 * card's footer links to the blog. Every user sees the same posts. The backend reads them from the
 * blog's WordPress REST api, and caches them for an hour.
 *
 * The widget is a CommunityCard, a column of CommunityNews's row. It renders nothing while the
 * posts load, and when there are none, e.g. a platform whose blog can't be reached, so that such a
 * platform never shows a card that then disappears. If the request fails, it shows the error.
 *
 * :param sessionContext: Session context used for authenticated requests.
 * :type sessionContext: SessionContext
 * :param apiUrl: Endpoint used to request the posts.
 * :type apiUrl: str
 * :param kind: "posts" for Latest Blog Posts, "announcements" for Latest Releases.
 * :type kind: str
 *
 * :returns: A JSX element containing the column and its card, or null.
 * :rtype: JSX.Element | null
 *
 * :example:
 *
 *     <BlogPosts sessionContext={sessionContext} apiUrl="/api/web/console/announcements/" kind="announcements" />
 */
import { gettext, interpolateNodes } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import useDashboardApi from "../../hooks/useDashboardApi";
import CommunityCard, { CommunityItem, CommunityList } from "../CommunityCard/Component";
import type { CommunityColor } from "../CommunityCard/Component";
import { dateTileParts, isRecent } from "../CommunityCard/format";
import { formatPostDate } from "./format";

/** A post of the blog. See BlogPost in smarter.apps.backoffice.console.dashboard.community.models. */
export interface BlogPost {
  /** The post's title, as plain text. */
  title: string;
  /** The post's permalink. */
  url: string;
  /** When the post was published, in ISO 8601, UTC. */
  publishedAt: string;
  /** The beginning of the post, as plain text. */
  excerpt: string;
}

/** The response of POST /api/web/console/blog-posts/ and /announcements/. See BlogPostsResponse. */
export interface BlogPostsResponse {
  /** The newest first. */
  posts: BlogPost[];
  /** The blog's url. */
  blogUrl: string;
}

export type BlogPostsKind = "posts" | "announcements";

interface BlogPostsProps {
  sessionContext: SessionContext;
  apiUrl: string;
  kind: BlogPostsKind;
}

/** A post is new for a week. */
const NEW_FOR_DAYS = 7;

/** Each kind's look and texts: whole sentences, so that each is translated as one. */
function look(kind: BlogPostsKind) {
  if (kind === "announcements") {
    return {
      id: "latest-releases",
      icon: "rocket",
      color: "success" as CommunityColor,
      title: gettext("Latest Releases"),
      subtitle: gettext("New releases of Smarter, from its blog"),
      error: gettext("Failed to load the latest releases: %(error)s"),
    };
  }
  return {
    id: "latest-blog-posts",
    icon: "book-open",
    color: "primary" as CommunityColor,
    title: gettext("Latest Blog Posts"),
    subtitle: gettext("Tutorials and articles from the Smarter blog"),
    error: gettext("Failed to load the latest blog posts: %(error)s"),
  };
}

function PostItem({ post, color }: { post: BlogPost; color: CommunityColor }) {
  const { month, day } = dateTileParts(post.publishedAt);
  return (
    <CommunityItem url={post.url} dateTime={post.publishedAt} color={color} month={month} day={day}>
      <span className="community-item-title">{post.title}</span>
      <span className="community-item-meta">
        <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
        {isRecent(post.publishedAt, NEW_FOR_DAYS) && (
          <span className={`badge badge-light-${color} fw-bold`}>{gettext("New")}</span>
        )}
      </span>
      {post.excerpt && <span className="community-item-excerpt">{post.excerpt}</span>}
    </CommunityItem>
  );
}

function BlogPosts({ sessionContext, apiUrl, kind }: BlogPostsProps) {
  const { data, error } = useDashboardApi<BlogPostsResponse>(sessionContext, apiUrl);
  const posts = data?.posts ?? [];
  const card = look(kind);

  let body;
  if (error) {
    body = <div className="text-danger fs-7">{interpolateNodes(card.error, { error })}</div>;
  } else if (posts.length === 0) {
    // loading, or a blog that can't be read: no card at all.
    return null;
  } else {
    body = (
      <CommunityList>
        {posts.map((post) => (
          <PostItem key={post.url} post={post} color={card.color} />
        ))}
      </CommunityList>
    );
  }

  const footer = data?.blogUrl ? { label: gettext("Read the blog"), url: data.blogUrl, icon: "arrow-right" } : null;

  return (
    <CommunityCard
      id={card.id}
      title={card.title}
      subtitle={card.subtitle}
      icon={card.icon}
      color={card.color}
      footer={footer}
    >
      {body}
    </CommunityCard>
  );
}

export default BlogPosts;
