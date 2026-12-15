import { render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { appContext, blogAnnouncements, blogPosts, sessionContext } from "@/mocks/fixtures";
import { blogAnnouncementsHandler, blogPostsHandler } from "@/mocks/handlers";
import { server } from "@test/server";

import BlogPosts from "@/components/BlogPosts/Component";
import { formatPostDate } from "@/components/BlogPosts/format";
import { dateTileParts } from "@/components/CommunityCard/format";

/** A link's name that contains the text: an item's link is named by its title, date and excerpt. */
const containing = (text: string) => (name: string) => name.includes(text);

const postsUrl = appContext.blogPostsApiUrl;
const announcementsUrl = appContext.blogAnnouncementsApiUrl;

describe("BlogPosts", () => {
  it("renders nothing while the posts load", () => {
    server.use(http.post(postsUrl, () => new Promise<Response>(() => {})));
    const { container } = render(<BlogPosts sessionContext={sessionContext} apiUrl={postsUrl} kind="posts" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists the latest blog posts, each linked to the post in a new tab, with its date and excerpt", async () => {
    server.use(blogPostsHandler);
    render(<BlogPosts sessionContext={sessionContext} apiUrl={postsUrl} kind="posts" />);
    const region = await screen.findByRole("region", { name: "Latest Blog Posts" });
    const items = within(region).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    const [first] = blogPosts.posts;
    const link = within(items[0]).getByRole("link", { name: containing(first.title) });
    expect(link).toHaveAttribute("href", first.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(items[0]).toHaveTextContent(first.excerpt);
    expect(within(items[0]).getByText(formatPostDate(first.publishedAt))).toHaveAttribute(
      "datetime",
      first.publishedAt,
    );
    // a post without an excerpt has only its tile, its title and its date.
    const third = blogPosts.posts[2];
    const { month, day } = dateTileParts(third.publishedAt);
    expect(items[2]).toHaveTextContent(`${month}${day}${third.title}${formatPostDate(third.publishedAt)}`, {
      normalizeWhitespace: true,
    });
    expect(within(region).getByRole("link", { name: "Read the blog" })).toHaveAttribute(
      "href",
      "https://blog.smarter.sh",
    );
  });

  it("lists the latest announcements", async () => {
    server.use(blogAnnouncementsHandler);
    render(<BlogPosts sessionContext={sessionContext} apiUrl={announcementsUrl} kind="announcements" />);
    const region = await screen.findByRole("region", { name: "Latest Releases" });
    expect(region).toHaveAttribute("id", "latest-releases");
    expect(region).toHaveTextContent("New releases of Smarter, from its blog");
    expect(
      within(region).getByRole("link", { name: containing(blogAnnouncements.posts[0].title) }),
    ).toBeInTheDocument();
  });

  it("renders nothing when there are no posts, e.g. a blog that can't be read", async () => {
    let answered = false;
    server.use(
      http.post(postsUrl, () => {
        answered = true;
        return HttpResponse.json({ posts: [], blogUrl: "https://blog.smarter.sh" });
      }),
    );
    const { container } = render(<BlogPosts sessionContext={sessionContext} apiUrl={postsUrl} kind="posts" />);
    await waitFor(() => expect(answered).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(container).toBeEmptyDOMElement();
  });

  it("marks a post of the last week as new", async () => {
    const recent = { ...blogPosts.posts[0], publishedAt: new Date().toISOString() };
    const old = { ...blogPosts.posts[1], publishedAt: "2020-01-01T00:00:00Z" };
    server.use(http.post(postsUrl, () => HttpResponse.json({ ...blogPosts, posts: [recent, old] })));
    render(<BlogPosts sessionContext={sessionContext} apiUrl={postsUrl} kind="posts" />);
    const region = await screen.findByRole("region", { name: "Latest Blog Posts" });
    const items = within(region).getAllByRole("listitem");
    expect(within(items[0]).getByText("New")).toBeInTheDocument();
    expect(within(items[1]).queryByText("New")).not.toBeInTheDocument();
  });

  it("hides the blog's link when the response has none", async () => {
    server.use(http.post(postsUrl, () => HttpResponse.json({ ...blogPosts, blogUrl: "" })));
    render(<BlogPosts sessionContext={sessionContext} apiUrl={postsUrl} kind="posts" />);
    await screen.findByRole("region", { name: "Latest Blog Posts" });
    expect(screen.queryByRole("link", { name: "Read the blog" })).not.toBeInTheDocument();
  });

  it("shows the error of a failed request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.post(announcementsUrl, () => HttpResponse.json({ error: "down" }, { status: 503 })));
    render(<BlogPosts sessionContext={sessionContext} apiUrl={announcementsUrl} kind="announcements" />);
    const region = await screen.findByRole("region", { name: "Latest Releases" });
    await waitFor(() => expect(region).toHaveTextContent("Failed to load the latest releases: Request failed: 503"));
  });

  it("formats a date, and keeps one it can't read", () => {
    expect(formatPostDate("not a date")).toBe("not a date");
    expect(formatPostDate("2026-12-15T16:58:10Z")).toMatch(/2026/);
  });
});
