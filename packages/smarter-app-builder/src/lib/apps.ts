/** The search and the sort of the list of apps, the links to them, and what of an app waits to be applied. */
import type { AppManifestItem, AppProjectDetail, AppProjectRow } from "../contract.gen";

/** The columns that sort the table, each of them a field of a row. */
export const SORT_FIELDS = ["name", "createdAt", "workedOnAt", "description", "status"] as const;

type SortField = (typeof SORT_FIELDS)[number];

/** How far an app is, from its start: the order in which the Status column sorts. */
const STATUSES: AppProjectRow["status"][] = ["designing", "new", "modified", "applied"];

/** The apps whose name or description has every word of the search, in the requested order, e.g. "-name". */
export function shownApps(apps: AppProjectRow[], search: string, ordering: string): AppProjectRow[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = apps.filter((app) => {
    const text = `${app.name} ${app.description}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  // the api's own order is the app that was worked on last first.
  if (!ordering) return found;
  const isDescending = ordering.startsWith("-");
  const field = (isDescending ? ordering.slice(1) : ordering) as SortField;
  const compare = (a: AppProjectRow, b: AppProjectRow) =>
    field === "status" ? STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) : a[field].localeCompare(b[field]);
  return found.sort((a, b) => (isDescending ? compare(b, a) : compare(a, b)));
}

/** The id of the app that a link of App Builder's opens, or empty for any other link. */
export function appOfLink(href: string): string {
  const url = new URL(href, window.location.href);
  const [, id = ""] = /^\/app-builder\/([^/]+)\/?$/.exec(url.pathname) ?? [];
  return url.origin === window.location.origin ? decodeURIComponent(id) : "";
}

/** A name for the app's repository: lowercase words, joined with hyphens. */
export function repositoryName(appName: string): string {
  const words = appName.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return words.join("-") || "my-app";
}

/** The most manifests that one request applies: the backend's MAXIMUM_APPLIED. */
const MAXIMUM_APPLIED = 100;

/** The app's manifests that the platform doesn't have as they are now: the new ones, and those that changed. */
export function manifestsToApply(detail: AppProjectDetail): AppManifestItem[] {
  const waiting = detail.manifests.filter(({ state }) => state === "new" || state === "modified");
  return waiting.slice(0, MAXIMUM_APPLIED);
}
