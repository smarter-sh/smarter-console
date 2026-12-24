/**
 * The console's sidebar: the logo, a filter that finds a page by its name, the Dashboard and its commands (App
 * Builder first), which are always visible, then the groups of lib/sidebar (Front Office, Back Office, Core and Documentation),
 * with the links that the session's sidebar has. The user may
 * collapse a group, and the browser remembers it; the group of the page opens whenever the user arrives at one of
 * its pages, and a filter opens every group that it finds something in. It is the theme's own sidebar (Keen's
 * app-sidebar and menu classes), so the theme's variables style it, e.g. --bs-app-sidebar-width and
 * --bs-app-sidebar-dark-bg-color. Below the theme's lg breakpoint it is a drawer that the header's button opens.
 *
 * :param open: Whether the drawer is open, below the lg breakpoint.
 * :param drawer: Whether the sidebar is a drawer: below the lg breakpoint.
 * :param onClose: Closes the drawer, e.g. on a click outside it.
 */
import { gettext } from "@smarter/common";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import type { ConsoleSession, ConsoleSidebar } from "@/contract.gen";
import {
  activeSidebarItem,
  collapsedSidebarGroups,
  consolePath,
  filterSidebarGroups,
  filterSidebarItems,
  isConsolePage,
  sidebarGroups,
  sidebarHome,
  storeCollapsedSidebarGroups,
  type SidebarGroup,
  type SidebarGroupId,
  type SidebarItem,
} from "@/lib/sidebar";

import "./Sidebar.css";

interface SidebarProps {
  session: ConsoleSession;
  open: boolean;
  drawer: boolean;
  onClose: () => void;
}

interface ItemLinkProps {
  item: SidebarItem;
  url: string;
  active: boolean;
  /** A count beside the label, e.g. the extensions with an update; none when 0. */
  badge: number;
  /** Called on a click, e.g. to close the drawer, so that the page it opens isn't behind it. */
  onNavigate?: () => void;
}

function ItemLink({ item, url, active, badge, onNavigate }: ItemLinkProps) {
  const external = "href" in item;
  const className = `menu-link${active ? " active" : ""}`;
  const content = (
    <>
      <span className="menu-icon">
        <i className={`ki-outline ${item.icon} fs-2`} aria-hidden="true" />
      </span>
      <span className="menu-title">{item.label}</span>
      {badge > 0 && (
        <span className="menu-badge">
          <span className="badge badge-warning" title={gettext("Updates available")}>
            {badge}
          </span>
        </span>
      )}
    </>
  );
  // a page that has moved into the console opens in place; any other loads the backend's page.
  if (!external && isConsolePage(url)) {
    return (
      <div className="menu-item">
        <Link
          className={className}
          to={consolePath(url)}
          aria-current={active ? "page" : undefined}
          data-smarter-onboarding={item.onboarding}
          onClick={onNavigate}
        >
          {content}
        </Link>
      </div>
    );
  }
  return (
    <div className="menu-item">
      <a
        className={className}
        href={url}
        aria-current={active ? "page" : undefined}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        data-smarter-onboarding={item.onboarding}
        onClick={onNavigate}
      >
        {content}
      </a>
    </div>
  );
}

/** An item's url: an external item's own, or the one the session's sidebar has for a page, which may be null. */
function itemUrl(item: SidebarItem, links: ConsoleSidebar): string | null {
  return "href" in item ? item.href : links[item.key];
}

/** The group that holds a page's item, if any. */
function groupOf(groups: SidebarGroup[], key: keyof ConsoleSidebar | null): SidebarGroupId | null {
  if (!key) return null;
  for (const group of groups) {
    for (const section of group.sections) {
      if (section.items.some((item) => "key" in item && item.key === key)) return group.id;
    }
  }
  return null;
}

export function Sidebar({ session, open, drawer, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const links = session.sidebar;
  const active = links ? activeSidebarItem(location.pathname, links) : null;
  const groups = sidebarGroups(session.branding, session.version);
  const activeGroup = groupOf(groups, active);
  // the page's own group is open on the first render too, e.g. after a reload, whatever the user collapsed.
  const [collapsed, setCollapsed] = useState<SidebarGroupId[]>(() =>
    collapsedSidebarGroups().filter((id) => id !== activeGroup),
  );
  const [query, setQuery] = useState("");

  // the group of the page opens when the user arrives at it, e.g. from the dashboard or a link, and may be collapsed
  // again after. React's pattern for state that follows a prop: compare with the last one, during the render.
  const [arrivedAt, setArrivedAt] = useState(active);
  if (arrivedAt !== active) {
    setArrivedAt(active);
    if (activeGroup && collapsed.includes(activeGroup)) setCollapsed(collapsed.filter((id) => id !== activeGroup));
  }

  if (!links) return null;
  const extensionUpdates = session.badges?.extensionUpdates ?? 0;
  // a link in the drawer closes it, so that the page it opens isn't behind it.
  const onNavigate = drawer ? onClose : undefined;
  const filtering = query.trim() !== "";

  function toggle(id: SidebarGroupId) {
    const next = collapsed.includes(id) ? collapsed.filter((other) => other !== id) : [...collapsed, id];
    setCollapsed(next);
    storeCollapsedSidebarGroups(next);
  }

  function renderItem(item: SidebarItem): ReactNode {
    const url = itemUrl(item, links as ConsoleSidebar);
    if (!url) return null;
    const isActive = "key" in item && item.key === active;
    const badge = "key" in item && item.key === "extensions" ? extensionUpdates : 0;
    return <ItemLink key={item.label} item={item} url={url} active={isActive} badge={badge} onNavigate={onNavigate} />;
  }

  // the items that the filter finds, in order, for Enter, which opens the first.
  const found: { item: SidebarItem; url: string }[] = [];
  const home = [];
  for (const item of filterSidebarItems(sidebarHome(), query)) {
    const link = renderItem(item);
    if (!link) continue;
    home.push(link);
    found.push({ item, url: itemUrl(item, links) as string });
  }
  const rendered = [];
  for (const group of filterSidebarGroups(groups, query)) {
    const sections = [];
    for (const section of group.sections) {
      const items = [];
      for (const item of section.items) {
        const link = renderItem(item);
        if (!link) continue;
        items.push(link);
        found.push({ item, url: itemUrl(item, links) as string });
      }
      if (items.length === 0) continue;
      sections.push(
        <div key={section.heading}>
          {section.heading && (
            <div className="menu-item pt-3">
              <div className="menu-content pb-1">
                <span className="menu-heading text-uppercase fs-8">{section.heading}</span>
              </div>
            </div>
          )}
          {items}
        </div>,
      );
    }
    if (sections.length === 0) continue;
    const expanded = filtering || !collapsed.includes(group.id);
    const bodyId = `smarter-sidebar-${group.id}`;
    rendered.push(
      <div key={group.id} className="smarter-sidebar-group">
        <div className="menu-item pt-5">
          <button
            type="button"
            className="smarter-sidebar-group-toggle menu-content d-flex align-items-center w-100 border-0 bg-transparent"
            aria-expanded={expanded}
            aria-controls={bodyId}
            // a filter shows each group that it finds something in, whatever the user collapsed.
            disabled={filtering}
            onClick={() => toggle(group.id)}
          >
            <span className="menu-heading fw-bolder text-uppercase fs-7 flex-grow-1 text-start">{group.heading}</span>
            <i className={`ki-outline ${expanded ? "ki-down" : "ki-right"} fs-6`} aria-hidden="true" />
          </button>
        </div>
        {expanded && (
          <div id={bodyId} role="group" aria-label={group.heading}>
            {sections}
          </div>
        )}
      </div>,
    );
  }

  function onFilterKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setQuery("");
      return;
    }
    if (event.key !== "Enter" || !filtering || found.length === 0) return;
    // Enter opens the first page that the filter finds, as a click on its link would.
    event.preventDefault();
    const { item, url } = found[0];
    setQuery("");
    onNavigate?.();
    if ("href" in item) window.open(url, "_blank", "noreferrer");
    else if (isConsolePage(url)) void navigate(consolePath(url));
    else window.location.assign(url);
  }

  const drawerClasses = drawer ? ` drawer drawer-start${open ? " drawer-on" : ""}` : "";
  return (
    <>
      <aside
        id="kt_app_sidebar"
        className={`app-sidebar flex-column${drawerClasses}`}
        aria-label={gettext("Sidebar")}
        aria-hidden={drawer && !open ? true : undefined}
      >
        <div className="app-sidebar-logo px-6" id="kt_app_sidebar_logo">
          <Link to="/" aria-label={session.branding.productName} onClick={onNavigate}>
            {/* large enough to read its wordmark, within the logo's area, which is the header's 70 px. */}
            <img alt="" src={session.branding.logoUrl} className="h-60px app-sidebar-logo-default" />
          </Link>
        </div>
        <div className="smarter-sidebar-filter px-6 pt-5">
          <div className="position-relative">
            <i
              className="ki-outline ki-magnifier fs-4 position-absolute top-50 translate-middle-y ms-3"
              aria-hidden="true"
            />
            <input
              type="search"
              className="form-control form-control-sm ps-10"
              placeholder={gettext("Find a page")}
              aria-label={gettext("Find a page")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onFilterKeyDown}
            />
          </div>
        </div>
        {/*
          the menu takes the sidebar's height below the logo and the filter, and scrolls. Keen's own sidebar gets its
          height from Keen's JavaScript, which the console doesn't load: flex-grow-1 with overflow-hidden lets the
          menu shrink to what is left, and h-100 gives the scrolling wrapper that height.
        */}
        <div className="app-sidebar-menu overflow-hidden flex-grow-1">
          <nav className="app-sidebar-wrapper hover-scroll-overlay-y h-100 py-5" aria-label={gettext("Main")}>
            <div className="menu menu-column menu-rounded menu-sub-indention px-3 fw-semibold fs-6">
              {home}
              {rendered}
              {filtering && found.length === 0 && (
                <div className="menu-item">
                  <div className="menu-content text-gray-500 fs-7">{gettext("No page has that name.")}</div>
                </div>
              )}
            </div>
          </nav>
        </div>
      </aside>
      {drawer && open && (
        <button
          type="button"
          className="drawer-overlay border-0 p-0"
          aria-label={gettext("Hide the sidebar")}
          onClick={onClose}
        />
      )}
    </>
  );
}
