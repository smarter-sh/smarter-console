/**
 * The sidebar's groups, sections and items. The backend sends each item's url in the session's sidebar, or null when
 * the platform or the user doesn't have it (smarter.apps.backoffice.console.session.views.sidebar); the console decides
 * the order, the labels and the icons.
 */
import { gettext, interpolate } from "@smarter/common";

import type { ConsoleBranding, ConsoleSidebar } from "@/contract.gen";
import {
  ACCOUNT_PATH,
  APP_BUILDER_PATH,
  APPROVALS_PATH,
  CLI_ACTIVITY_PATH,
  DASHBOARD_PATH,
  EXTENSIONS_PATH,
  REPORTS_PATH,
  USERS_PATH,
} from "@/lib/const";
import { JSON_SCHEMAS_PATH, MANIFESTS_PATH, OPENAPI_PATH } from "@/lib/docs";
import { DROPZONE_PATH, PASSTHROUGH_PATH, TERMINAL_PATH } from "@/lib/tools";
import { LIST_PAGES } from "@/lib/lists";

/**
 * The paths of the console's pages that the sidebar opens in place. Any other link, e.g. Django admin, loads the
 * backend's page.
 */
export const CONSOLE_PAGE_PATHS = [
  DASHBOARD_PATH,
  CLI_ACTIVITY_PATH,
  REPORTS_PATH,
  ACCOUNT_PATH,
  USERS_PATH,
  EXTENSIONS_PATH,
  APPROVALS_PATH,
  APP_BUILDER_PATH,
  DROPZONE_PATH,
  PASSTHROUGH_PATH,
  TERMINAL_PATH,
  MANIFESTS_PATH,
  JSON_SCHEMAS_PATH,
  OPENAPI_PATH,
  ...LIST_PAGES.map((page) => page.path),
];

/** The project's change log, which the Documentation section links to. */
export const CHANGELOG_URL = "https://github.com/smarter-sh/smarter/blob/main/changelogs/CHANGELOG.md";

interface SidebarItemBase {
  label: string;
  /** A Keenicons outline icon, e.g. "ki-category". */
  icon: string;
  /** The onboarding hint that points at it, if any. See @smarter/onboarding. */
  onboarding?: string;
}

/** A page of the platform, by the name of its url in the session's sidebar. */
export interface SidebarPageItem extends SidebarItemBase {
  key: keyof ConsoleSidebar;
}

/** A page elsewhere, which opens in a new tab. */
export interface SidebarExternalItem extends SidebarItemBase {
  href: string;
}

export type SidebarItem = SidebarPageItem | SidebarExternalItem;

/** A section of a group: a heading over its items. */
export interface SidebarSection {
  /** Empty for the only section of a group, whose own heading is enough. */
  heading: string;
  items: SidebarItem[];
}

/**
 * The groups. The first three are the groups of the backend's Django apps (smarter.apps.frontoffice, .backoffice and
 * .core): what the platform's visitors use, the machinery behind it, and the account and governance under everything.
 * The documentation is the last.
 */
export type SidebarGroupId = "frontOffice" | "backOffice" | "core" | "documentation";

/** A group of sections, which the user may collapse. */
export interface SidebarGroup {
  id: SidebarGroupId;
  heading: string;
  sections: SidebarSection[];
}

/**
 * The Dashboard and its commands, above the groups. They are always visible: no group holds them, so nothing
 * collapses them. A function, so that the labels are translated.
 */
export function sidebarHome(): SidebarPageItem[] {
  return [
    { key: "dashboard", label: gettext("Dashboard"), icon: "ki-category" },
    { key: "appBuilder", label: gettext("App Builder"), icon: "ki-rocket" },
    { key: "promptPassthrough", label: gettext("Prompt Passthrough"), icon: "ki-code" },
    { key: "manifestDropZone", label: gettext("Apply Manifest"), icon: "ki-gear" },
    { key: "terminal", label: gettext("Terminal"), icon: "ki-screen" },
  ];
}

/**
 * The groups, in order. A function, rather than a constant, so that the labels are translated when the
 * sidebar renders.
 *
 * @param branding - The platform's branding, for the documentation's links.
 * @param version - The platform's version, which the change log's label names.
 */
export function sidebarGroups(branding: ConsoleBranding, version: string): SidebarGroup[] {
  return [
    {
      id: "frontOffice",
      heading: gettext("Front Office"),
      sections: [
        {
          heading: gettext("Harnesses"),
          items: [
            {
              key: "workbench",
              label: gettext("LLM Clients"),
              icon: "ki-message-programming",
              onboarding: "sidebar-llmclients",
            },
            { key: "orchestrators", label: gettext("Orchestrators"), icon: "ki-route" },
            { key: "interviews", label: gettext("Interviews"), icon: "ki-questionnaire-tablet" },
            { key: "catalogs", label: gettext("Catalogs"), icon: "ki-basket" },
          ],
        },
        {
          heading: gettext("Publishing"),
          items: [
            { key: "apiKeys", label: gettext("API Keys"), icon: "ki-key" },
            { key: "customDomains", label: gettext("Custom Domains"), icon: "ki-arrow-circle-right" },
          ],
        },
      ],
    },
    {
      id: "backOffice",
      heading: gettext("Back Office"),
      sections: [
        {
          heading: gettext("Models"),
          items: [
            { key: "providers", label: gettext("Providers"), icon: "ki-shop" },
            { key: "proxies", label: gettext("Proxies"), icon: "ki-data" },
            { key: "llmhost", label: gettext("LLM Hosts"), icon: "ki-message-programming" },
            { key: "llmhostcompute", label: gettext("LLM Host Compute"), icon: "ki-technology-2" },
          ],
        },
        {
          heading: gettext("Tools"),
          items: [
            { key: "extensions", label: gettext("Extensions"), icon: "ki-element-plus" },
            { key: "plugins", label: gettext("LLM Tools"), icon: "ki-cube-2" },
            { key: "mcpclients", label: gettext("MCP Clients"), icon: "ki-message-programming" },
            { key: "connections", label: gettext("Connections"), icon: "ki-password-check" },
            { key: "approvals", label: gettext("Approvals"), icon: "ki-shield-tick" },
          ],
        },
        {
          heading: gettext("RAG"),
          items: [
            { key: "vectorsearches", label: gettext("Vectorsearches"), icon: "ki-data" },
            { key: "vectorstores", label: gettext("Vectorstores"), icon: "ki-data" },
          ],
        },
        {
          heading: gettext("App Storage"),
          items: [
            { key: "databases", label: gettext("Databases"), icon: "ki-data" },
            { key: "fileStores", label: gettext("File Stores"), icon: "ki-folder" },
          ],
        },
      ],
    },
    {
      id: "core",
      heading: gettext("Core"),
      sections: [
        {
          heading: gettext("Governance"),
          items: [
            { key: "budgets", label: gettext("Budgets"), icon: "ki-dollar" },
            { key: "guardrails", label: gettext("Guardrails"), icon: "ki-check" },
            { key: "secrets", label: gettext("Secrets"), icon: "ki-lock" },
            { key: "reports", label: gettext("Reports"), icon: "ki-chart-simple" },
            { key: "cliActivity", label: gettext("CLI Activity"), icon: "ki-graph-up" },
          ],
        },
        {
          heading: gettext("Settings"),
          items: [
            { key: "account", label: gettext("Account"), icon: "ki-bank" },
            { key: "users", label: gettext("Users"), icon: "ki-user-tick" },
            { key: "infrastructureResources", label: gettext("Infrastructure Resources"), icon: "ki-cloud" },
            { key: "admin", label: gettext("Django Admin"), icon: "ki-setting-2" },
          ],
        },
      ],
    },
    {
      id: "documentation",
      heading: gettext("Documentation"),
      // one section, which needs no heading of its own under the group's.
      sections: [
        {
          heading: "",
          items: [
            { href: branding.projectDocsUrl, label: gettext("Read the Docs"), icon: "ki-book-open" },
            { href: branding.projectWebsiteUrl, label: gettext("Project Web Site"), icon: "ki-abstract-14" },
            { key: "exampleManifests", label: gettext("Example Manifests"), icon: "ki-document" },
            { key: "openapi", label: gettext("OpenAPI Contract"), icon: "ki-document" },
            { key: "jsonSchemas", label: gettext("Json Schemas"), icon: "ki-document" },
            {
              href: CHANGELOG_URL,
              label: interpolate(gettext("GitHub Change Log %(version)s"), { version }),
              icon: "ki-github",
            },
          ],
        },
      ],
    },
  ];
}

/**
 * The items that a filter's text finds: those whose label holds it, case ignored.
 *
 * @param items - The items.
 * @param query - The filter's text; blank keeps every item.
 * @returns The items that it finds.
 */
export function filterSidebarItems<T extends SidebarItem>(items: T[], query: string): T[] {
  const text = query.trim().toLocaleLowerCase();
  return items.filter((item) => item.label.toLocaleLowerCase().includes(text));
}

/**
 * The groups that a filter's text finds: the items whose label holds it, case ignored. A section or a group whose
 * heading holds it keeps all its items, so that "rag" finds both vector pages. Sections and groups left without
 * items are left out.
 *
 * @param groups - The groups, from sidebarGroups.
 * @param query - The filter's text; blank keeps every group as it is.
 * @returns The groups that it finds.
 */
export function filterSidebarGroups(groups: SidebarGroup[], query: string): SidebarGroup[] {
  const text = query.trim().toLocaleLowerCase();
  if (!text) return groups;
  const holds = (label: string) => label.toLocaleLowerCase().includes(text);
  const found: SidebarGroup[] = [];
  for (const group of groups) {
    if (holds(group.heading)) {
      found.push(group);
      continue;
    }
    const sections = group.sections
      .map((section) =>
        holds(section.heading) ? section : { ...section, items: filterSidebarItems(section.items, query) },
      )
      .filter((section) => section.items.length > 0);
    if (sections.length > 0) found.push({ ...group, sections });
  }
  return found;
}

/** Where the browser keeps the groups that the user collapsed, as a JSON list of SidebarGroupId. */
export const SIDEBAR_COLLAPSED_KEY = "smarter-console-sidebar-collapsed";

const GROUP_IDS: SidebarGroupId[] = ["frontOffice", "backOffice", "core", "documentation"];

/** The groups that the user collapsed; none at first, or when storage is blocked or holds something else. */
export function collapsedSidebarGroups(): SidebarGroupId[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SIDEBAR_COLLAPSED_KEY) ?? "[]");
    if (!Array.isArray(stored)) return [];
    return GROUP_IDS.filter((id) => stored.includes(id));
  } catch {
    // storage may be blocked, or hold something that isn't JSON.
    return [];
  }
}

/**
 * Keep the groups that the user collapsed, for their next visit.
 *
 * @param groups - The collapsed groups.
 */
export function storeCollapsedSidebarGroups(groups: SidebarGroupId[]): void {
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, JSON.stringify(groups));
  } catch {
    // storage may be blocked: the groups stay collapsed until the page is reloaded.
  }
}

/**
 * The item of a page: the one whose url is the longest that begins the page's path, so that a resource's own
 * pages, e.g. /secret/secrets/rMTAwx/, show under their list's item, /secret/.
 *
 * @param path - The page's path.
 * @param sidebar - The session's sidebar.
 * @returns The item's key, or null for a page of no item.
 */
export function activeSidebarItem(path: string, sidebar: ConsoleSidebar): keyof ConsoleSidebar | null {
  let active: keyof ConsoleSidebar | null = null;
  let longest = 0;
  // the backend's urls end with a slash, and the console's routes don't: /dashboard is /dashboard/'s page.
  const page = path.endsWith("/") ? path : `${path}/`;
  for (const [key, url] of Object.entries(sidebar) as [keyof ConsoleSidebar, string | null][]) {
    if (!url || !page.startsWith(url) || url.length <= longest) continue;
    active = key;
    longest = url.length;
  }
  return active;
}

/**
 * A backend url's path in the console: the backend's urls end with a slash, the console's routes don't.
 *
 * @param url - A link's url, e.g. /dashboard/.
 * @returns Its path without the trailing slash, e.g. /dashboard.
 */
export function consolePath(url: string): string {
  if (url.length > 1 && url.endsWith("/")) return url.slice(0, -1);
  return url;
}

/**
 * Whether a link's page has moved into the console, so that it opens in place.
 *
 * @param url - The link's url, as the session's sidebar has it.
 * @returns True for one of CONSOLE_PAGE_PATHS.
 */
export function isConsolePage(url: string): boolean {
  return CONSOLE_PAGE_PATHS.includes(consolePath(url));
}
