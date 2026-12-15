/** How Latest Blog Posts and Latest Releases show a post's date. */
/** The post's date, e.g. Dec 15, 2026, in the browser's time zone. */
export function formatPostDate(publishedAt: string): string {
  const parsed = new Date(publishedAt);
  return Number.isNaN(parsed.getTime()) ? publishedAt : parsed.toLocaleDateString(undefined, { dateStyle: "medium" });
}
