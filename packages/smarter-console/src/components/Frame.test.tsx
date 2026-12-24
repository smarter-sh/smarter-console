/** The signed-in frame: the sidebar's links, its active item and badge, the drawer, and the theme's layout. */
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dashboardHandlers } from "@smarter/dashboard/mocks";
import { welcomeHandlers } from "@smarter/welcome/mocks";

import { server } from "@test/server";

import App from "@/App";
import type { ConsoleSession } from "@/contract.gen";
import {
  activeSidebarItem,
  CHANGELOG_URL,
  collapsedSidebarGroups,
  consolePath,
  filterSidebarGroups,
  SIDEBAR_COLLAPSED_KEY,
  sidebarGroups,
  storeCollapsedSidebarGroups,
} from "@/lib/sidebar";
import {
  APP_BODY_CLASS,
  APP_LAYOUT_ATTRIBUTES,
  belowLgQuery,
  resolveThemeMode,
  THEME_KEY,
  THEME_MODE_KEY,
  themeMode,
} from "@/lib/theme";
import { userMenuContext } from "@/lib/userMenu";
import { Sidebar } from "@/components/Sidebar";
import { onboardingContext, welcomeContext } from "@/lib/welcome";
import { userSession, userSidebar } from "@/mocks/fixtures";
import { sessionHandler } from "@/mocks/handlers";
import { routes } from "@/router";

// a signed-in user lands on the dashboard, whose widgets call the dashboard api.
beforeEach(() => {
  server.use(...dashboardHandlers);
});

function mountAt(path: string, session: ConsoleSession = userSession) {
  server.use(sessionHandler(session));
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  return router;
}

/** The sidebar's links, once the session has arrived. */
function findSidebar() {
  return screen.findByRole("navigation", { name: "Main" });
}

/** Pretend the window is narrower than the theme's lg breakpoint. */
function narrowWindow() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the sidebar", () => {
  it("shows the logo large enough to read its wordmark, within the header's height", async () => {
    mountAt("/");
    const home = within(await screen.findByRole("complementary", { name: "Sidebar" })).getByRole("link", {
      name: userSession.branding.productName,
    });
    // eslint-disable-next-line testing-library/no-node-access -- the logo is decorative: its link has the name.
    expect(home.querySelector("img")).toHaveClass("h-60px");
  });

  it("links to the session's pages, and leaves out the ones it doesn't have", async () => {
    mountAt("/");
    const nav = await findSidebar();
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(within(nav).getByRole("link", { name: "Budgets" })).toHaveAttribute("href", "/budget");
    for (const name of ["Terminal", "Proxies", "Vectorstores", "Infrastructure Resources", "Django Admin"]) {
      expect(within(nav).queryByRole("link", { name })).not.toBeInTheDocument();
    }
    expect(within(nav).queryByText("Settings")).not.toBeInTheDocument();
    expect(within(nav).getByText("Governance")).toBeInTheDocument();
  });

  it("shows a superuser's items, and the extensions with an update", async () => {
    const sidebarLinks = {
      ...userSidebar,
      terminal: "/dashboard/terminal/",
      infrastructureResources: "/infra/",
      admin: "/admin/",
    };
    mountAt("/", { ...userSession, sidebar: sidebarLinks, badges: { extensionUpdates: 2 } });
    const nav = await findSidebar();
    // The Terminal is a console page, so the sidebar links to its route.
    expect(within(nav).getByRole("link", { name: "Terminal" })).toHaveAttribute("href", "/dashboard/terminal");
    expect(within(nav).getByRole("link", { name: "Django Admin" })).toHaveAttribute("href", "/admin/");
    expect(within(nav).getByText("Settings")).toBeInTheDocument();
    expect(within(nav).getByTitle("Updates available")).toHaveTextContent("2");
  });

  it("opens the documentation in a new tab, and names the version in the change log's link", async () => {
    mountAt("/");
    const nav = await findSidebar();
    const changelog = within(nav).getByRole("link", { name: `GitHub Change Log ${userSession.version}` });
    expect(changelog).toHaveAttribute("href", CHANGELOG_URL);
    expect(changelog).toHaveAttribute("target", "_blank");
    expect(within(nav).getByRole("link", { name: "Read the Docs" })).toHaveAttribute(
      "href",
      userSession.branding.projectDocsUrl,
    );
  });

  it("marks the item of the page", async () => {
    mountAt("/secret/secrets/rMTAwx/");
    const nav = await findSidebar();
    expect(within(nav).getByRole("link", { name: "Secrets" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });

  it("finds the item whose url is the longest that begins the path", () => {
    // /llmhost/compute/ is under /llmhost/, and the longer url wins.
    expect(activeSidebarItem("/llmhost/compute/", userSidebar)).toBe("llmhostcompute");
    expect(activeSidebarItem("/llmhost/", userSidebar)).toBe("llmhost");
    expect(activeSidebarItem("/extensions/weather/", userSidebar)).toBe("extensions");
    expect(activeSidebarItem("/", userSidebar)).toBeNull();
    // a console route has no trailing slash.
    expect(activeSidebarItem("/dashboard", userSidebar)).toBe("dashboard");
    expect(consolePath("/")).toBe("/");
  });

  it("marks the item of a backend page, which it loads rather than opening in place", () => {
    const session = { ...userSession, badges: null, sidebar: { ...userSidebar, admin: "/admin/" } };
    render(
      <MemoryRouter initialEntries={["/admin/"]}>
        <Sidebar session={session} open={false} drawer={false} onClose={() => {}} />
      </MemoryRouter>,
    );
    const admin = screen.getByRole("link", { name: "Django Admin" });
    expect(admin).toHaveAttribute("href", "/admin/");
    expect(admin).toHaveAttribute("aria-current", "page");
    expect(admin).not.toHaveAttribute("target");
  });

  it("is left out of a session without its links", () => {
    const { container } = render(
      <MemoryRouter>
        <Sidebar session={{ ...userSession, sidebar: null }} open={false} drawer={false} onClose={() => {}} />
      </MemoryRouter>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("the sidebar's groups", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("puts the sections in Front Office, Back Office, Core and Documentation, in that order", async () => {
    mountAt("/");
    const nav = await findSidebar();
    expect(
      within(within(nav).getByRole("group", { name: "Front Office" })).getByRole("link", { name: "LLM Clients" }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole("group", { name: "Back Office" })).toHaveTextContent("Providers");
    expect(within(nav).getByRole("group", { name: "Core" })).toHaveTextContent("Guardrails");
    expect(within(nav).getByRole("group", { name: "Core" })).not.toHaveTextContent("Read the Docs");
    expect(within(nav).getByRole("group", { name: "Documentation" })).toHaveTextContent("Read the Docs");
    const headings = within(nav)
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(headings).toEqual(["Front Office", "Back Office", "Core", "Documentation"]);
  });

  it("shows the Dashboard and its commands first, App Builder at the top, whatever is collapsed", async () => {
    storeCollapsedSidebarGroups(["frontOffice", "backOffice", "core", "documentation"]);
    mountAt("/", { ...userSession, sidebar: { ...userSidebar, terminal: "/dashboard/terminal/" } });
    const nav = await findSidebar();
    const labels = within(nav)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(labels).toEqual(["Dashboard", "App Builder", "Prompt Passthrough", "Apply Manifest", "Terminal"]);
  });

  it("finds the Dashboard's commands by their names", async () => {
    const user = userEvent.setup();
    mountAt("/");
    const nav = await findSidebar();
    await user.type(screen.getByRole("searchbox", { name: "Find a page" }), "passthrough");
    expect(within(nav).getAllByRole("link")).toHaveLength(1);
    expect(within(nav).getByRole("link", { name: "Prompt Passthrough" })).toBeInTheDocument();
  });

  it("collapses a group, and remembers it", async () => {
    const user = userEvent.setup();
    mountAt("/");
    const nav = await findSidebar();
    const toggle = within(nav).getByRole("button", { name: "Back Office" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(within(nav).queryByRole("link", { name: "Providers" })).not.toBeInTheDocument();
    expect(collapsedSidebarGroups()).toEqual(["backOffice"]);
    await user.click(toggle);
    expect(within(nav).getByRole("link", { name: "Providers" })).toBeInTheDocument();
    expect(collapsedSidebarGroups()).toEqual([]);
  });

  it("opens the group of the page, whatever the user collapsed", async () => {
    storeCollapsedSidebarGroups(["core", "frontOffice"]);
    const router = mountAt("/secret/");
    const nav = await findSidebar();
    expect(within(nav).getByRole("link", { name: "Secrets" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).queryByRole("link", { name: "API Keys" })).not.toBeInTheDocument();
    // arriving at a page of a collapsed group opens it.
    await act(() => router.navigate("/authtoken"));
    expect(within(nav).getByRole("link", { name: "API Keys" })).toBeInTheDocument();
  });

  it("finds a page by its name, and by its section's name", async () => {
    const user = userEvent.setup();
    mountAt("/");
    const nav = await findSidebar();
    const filter = screen.getByRole("searchbox", { name: "Find a page" });
    await user.type(filter, "secret");
    expect(within(nav).getAllByRole("link")).toHaveLength(1);
    expect(within(nav).getByRole("link", { name: "Secrets" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Core" })).toBeDisabled();
    await user.clear(filter);
    await user.type(filter, "rag");
    expect(within(nav).getByRole("link", { name: "Vectorsearches" })).toBeInTheDocument();
    await user.type(filter, "zzz");
    expect(within(nav).getByText("No page has that name.")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(filter).toHaveValue("");
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("opens the first page that the filter finds on Enter", async () => {
    const user = userEvent.setup();
    const router = mountAt("/");
    await findSidebar();
    const filter = screen.getByRole("searchbox", { name: "Find a page" });
    await user.type(filter, "guardrail{Enter}");
    // the list's route loads its package first.
    await waitFor(() => expect(router.state.location.pathname).toBe("/guardrail"));
    expect(filter).toHaveValue("");
    // Enter without a filter does nothing.
    await user.type(filter, "{Enter}");
    expect(router.state.location.pathname).toBe("/guardrail");
  });

  it("opens a backend page, or an external one, on Enter", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    const open = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    vi.stubGlobal("open", open);
    const session = { ...userSession, badges: null, sidebar: { ...userSidebar, admin: "/admin/" } };
    render(
      <MemoryRouter>
        <Sidebar session={session} open={false} drawer={false} onClose={() => {}} />
      </MemoryRouter>,
    );
    const filter = screen.getByRole("searchbox", { name: "Find a page" });
    await user.type(filter, "django{Enter}");
    expect(assign).toHaveBeenCalledWith("/admin/");
    await user.type(filter, "change log{Enter}");
    expect(open).toHaveBeenCalledWith(CHANGELOG_URL, "_blank", "noreferrer");
  });

  it("filters the groups by their items' labels and their sections' and groups' headings", () => {
    const groups = sidebarGroups(userSession.branding, userSession.version);
    expect(filterSidebarGroups(groups, "  ")).toBe(groups);
    const core = filterSidebarGroups(groups, "CORE");
    expect(core.map((group) => group.id)).toEqual(["core"]);
    expect(core[0].sections).toEqual(groups[2].sections);
    const hosts = filterSidebarGroups(groups, "llm host");
    expect(
      hosts.flatMap((group) => group.sections.flatMap((section) => section.items.map((item) => item.label))),
    ).toEqual(["LLM Hosts", "LLM Host Compute"]);
  });

  it("reads no collapsed groups from storage that holds something else", () => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, "not json");
    expect(collapsedSidebarGroups()).toEqual([]);
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, '{"core": true}');
    expect(collapsedSidebarGroups()).toEqual([]);
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, '["core", "no-such-group"]');
    expect(collapsedSidebarGroups()).toEqual(["core"]);
  });

  it("keeps working while storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => storeCollapsedSidebarGroups(["core"])).not.toThrow();
    vi.restoreAllMocks();
  });
});

describe("the theme's layout", () => {
  it("turns on the theme's app layout while the frame is shown", async () => {
    mountAt("/");
    await findSidebar();
    // the layout's effect sets them after the frame renders.
    await waitFor(() => expect(document.body).toHaveClass(APP_BODY_CLASS));
    for (const [name, value] of Object.entries(APP_LAYOUT_ATTRIBUTES)) {
      expect(document.body).toHaveAttribute(name, value);
    }
  });

  it("reads the lg breakpoint from the theme", () => {
    document.documentElement.style.setProperty("--bs-breakpoint-lg", "1200px");
    expect(belowLgQuery()).toBe("(max-width: calc(1200px - 0.02px))");
    document.documentElement.style.removeProperty("--bs-breakpoint-lg");
    expect(belowLgQuery()).toBe("(max-width: calc(992px - 0.02px))");
  });

  it("is a drawer below the lg breakpoint, which the header opens, and Escape and the overlay close", async () => {
    narrowWindow();
    mountAt("/");
    const user = userEvent.setup();
    // the closed drawer is aria-hidden, which has no accessible name: find it by its label.
    const aside = await screen.findByLabelText("Sidebar");
    expect(aside).toHaveClass("drawer", "drawer-start");
    expect(aside).not.toHaveClass("drawer-on");

    await user.click(screen.getByRole("button", { name: "Show the sidebar" }));
    expect(aside).toHaveClass("drawer-on");
    // another key leaves it open.
    await user.keyboard("{Enter}");
    expect(aside).toHaveClass("drawer-on");
    await user.keyboard("{Escape}");
    expect(aside).not.toHaveClass("drawer-on");

    await user.click(screen.getByRole("button", { name: "Show the sidebar" }));
    await user.click(screen.getByRole("button", { name: "Hide the sidebar" }));
    expect(aside).not.toHaveClass("drawer-on");
  });

  it("closes the drawer when one of its links opens a page, so that the page isn't behind it", async () => {
    narrowWindow();
    const router = mountAt("/secret/secrets/rMTAwx/");
    const user = userEvent.setup();
    const aside = await screen.findByLabelText("Sidebar");
    await user.click(screen.getByRole("button", { name: "Show the sidebar" }));
    expect(aside).toHaveClass("drawer-on");

    await user.click(within(aside).getByRole("link", { name: "Dashboard" }));
    // the dashboard's route is lazy: the router commits it once its chunk has loaded.
    await waitFor(() => expect(router.state.location.pathname).toBe("/dashboard"));
    expect(aside).not.toHaveClass("drawer-on");

    await user.click(screen.getByRole("button", { name: "Show the sidebar" }));
    await user.click(within(aside).getByRole("link", { name: userSession.branding.productName }));
    expect(aside).not.toHaveClass("drawer-on");
  });

  it("leaves the sidebar's links alone from the lg breakpoint up, where it isn't a drawer", async () => {
    const router = mountAt("/secret/secrets/rMTAwx/");
    const user = userEvent.setup();
    await user.click(within(await findSidebar()).getByRole("link", { name: "Dashboard" }));
    // the dashboard's route is lazy: the router commits it once its chunk has loaded.
    await waitFor(() => expect(router.state.location.pathname).toBe("/dashboard"));
    expect(screen.getByLabelText("Sidebar")).not.toHaveClass("drawer");
  });
});

describe("the user menu's context", () => {
  it("comes from the session", () => {
    const context = userMenuContext(userSession, "/secret/");
    expect(context.isAuthenticated).toBe(true);
    expect(context.user.email).toBe(userSession.user!.email);
    expect(context.user.administersAccount).toBe(userSession.user!.administersAccount);
    expect(context.accountName).toBe(userSession.account!.name);
    expect(context.urls.next).toBe("/secret/");
    expect(context.urls.logout).toBe("/api/web/account/logout/");
    expect(context.sessionContext.csrfCookieName).toBe(userSession.cookies.csrfCookieName);
    expect(context.sessionContext.smarterRequestId).toMatch(/^[0-9a-f]{32}$/);
  });

  it("is empty for a visitor's session", () => {
    const context = userMenuContext({ ...userSession, isAuthenticated: false, user: null, account: null }, "/");
    expect(context.user.username).toBe("");
    expect(context.accountName).toBe("");
    expect(context.userProfileCount).toBe(0);
  });
});

describe("the welcome dialog", () => {
  it("opens by itself when the session says so, and the user menu's Welcome Tour opens it again", async () => {
    server.use(...welcomeHandlers);
    mountAt("/", { ...userSession, welcome: { showAtStartup: true, show: true } });
    const user = userEvent.setup();
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "ada@example.com" }));
    await user.click(screen.getByRole("button", { name: "Welcome Tour" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("stays closed when the session says so", async () => {
    mountAt("/");
    await findSidebar();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("takes its context, and the onboarding state, from the session", () => {
    const context = welcomeContext({
      ...userSession,
      onboarding: { enabled: true, seen: ["sidebar_llmclients", "no-such-hint"] },
    });
    expect(context?.apiUrl).toBe("/api/web/console/welcome/");
    expect(context?.dismissApiUrl).toBe("/api/web/console/welcome/dismiss/");
    expect(context?.firstName).toBe(userSession.user!.firstName);
    expect(context?.onboarding?.apiUrl).toBe("/api/web/console/onboarding/seen/");
    // a hint that the console doesn't know is dropped.
    expect(context?.onboarding?.seen).toEqual(["sidebar_llmclients"]);
    expect(welcomeContext({ ...userSession, welcome: null })).toBeNull();
    expect(onboardingContext({ ...userSession, onboarding: null })).toBeNull();
  });

  it("uses the page's host without a cookie domain, and no first name without a user", () => {
    const context = welcomeContext({
      ...userSession,
      user: null,
      cookies: { ...userSession.cookies, cookieDomain: "" },
    });
    expect(context?.firstName).toBe("");
    expect(context?.sessionContext.cookieDomain).toBe(window.location.hostname);
    expect(context?.onboarding?.cookieDomain).toBe(window.location.hostname);
  });
});

describe("the header", () => {
  it("shows the product's name above the Did you know? tip", async () => {
    mountAt("/");
    const tip = await screen.findByRole("complementary", { name: "Did you know?" });
    const header = within(screen.getByRole("banner"));
    const title = header.getByRole("heading", { level: 1, name: userSession.branding.productName });
    expect(title.compareDocumentPosition(tip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the product's name while the tip's switch is off", async () => {
    mountAt("/", { ...userSession, flags: { ...userSession.flags, didYouKnow: false } });
    await findSidebar();
    expect(screen.getByRole("heading", { level: 1, name: userSession.branding.productName })).toBeInTheDocument();
  });

  it("shows the Did you know? tip while its switch is on", async () => {
    mountAt("/");
    expect(await screen.findByRole("complementary", { name: "Did you know?" })).toBeInTheDocument();
  });

  it("leaves the tip out while its switch is off", async () => {
    mountAt("/", { ...userSession, flags: { ...userSession.flags, didYouKnow: false } });
    await findSidebar();
    expect(screen.queryByRole("complementary", { name: "Did you know?" })).not.toBeInTheDocument();
  });

  it("switches the theme's mode, and stores it where the theme's JavaScript does", async () => {
    mountAt("/");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Theme" }));
    await user.click(screen.getByRole("button", { name: "Dark" }));
    expect(document.documentElement).toHaveAttribute("data-bs-theme", "dark");
    expect(localStorage.getItem(THEME_MODE_KEY)).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(themeMode()).toBe("dark");
    await user.click(screen.getByRole("button", { name: "Theme" }));
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Light" }));
    expect(document.documentElement).toHaveAttribute("data-bs-theme", "light");
  });

  it("follows the system's mode for System", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    expect(resolveThemeMode("system")).toBe("dark");
    expect(resolveThemeMode("light")).toBe("light");
    localStorage.setItem(THEME_MODE_KEY, "nonsense");
    expect(themeMode()).toBe("light");
  });

  it("is light for System when the system prefers light, or the browser can't say", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    expect(resolveThemeMode("system")).toBe("light");
    vi.stubGlobal("matchMedia", undefined);
    expect(resolveThemeMode("system")).toBe("light");
  });
});
