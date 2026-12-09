/**
 * ListView
 *
 * Renders a responsive, table-based list of authtoken resources with key details and actions.
 * Features:
 * - Displays the API keys in a table whose columns are all sortable, with the list api, so that a list of hundreds of
 *   keys is read a page at a time: name, description, tags, owner, the resource that a key may call, when it was
 *   last used, when it expires, when it was created and updated, and its status. A tag narrows the list to the keys
 *   with that tag.
 * - Integrates Toolbar for per-authtoken actions (open, edit, clone, rename, delete).
 * - Formats dates and status using shared utilities.
 * - Shows skeleton (ghost) rows while loading, and supports incremental rendering for large lists.
 *
 * Props:
 * @param isLoading - Whether the authtoken data is loading (shows skeleton rows if true).
 * @param ghostRows - Number of skeleton rows to display while loading.
 * @param sessionContext - Authentication and API context for actions.
 * @param authtokens - Array of authtoken objects to display.
 * @param onRequery - Callback to refresh authtoken data.
 *
 * Usage:
 * <ListView
 *   sessionContext={sessionContext}
 *   authtokens={authtokens}
 *   isLoading={isLoading}
 *   ghostRows={ghostRows}
 *   onRequery={onRequery}
 * />
 *
 * Intended for views where authtokens are presented in a list/table format.
 */
import React, { useState, useEffect } from "react";

import { gettext, SkeletonRows, SortableHeader, TagChips } from "@smarter/common";
import type { Filtering, SessionContext, SkeletonColumn, Sorting } from "@smarter/common";
import { formatDateTime } from "@smarter/common";

import type { AuthToken, AuthTokenListViewProps } from "../../lib/Types";
import { Toolbar } from "../Toolbar";
import { StatusBar } from "../StatusBar";
import { loggerPrefix } from "../../lib/const";

import "./styles.css";

/**
 * TableHeader
 *
 * Renders the table header row for the authtoken list, including column titles for all displayed fields.
 * Its sortable columns sort the list, with the list api (see SortableHeader).
 */
const TableHeader = ({ sorting }: { sorting?: Sorting }) => {
  return (
    <thead className="table-light border-bottom-2">
      <tr className="">
        <SortableHeader column="name" sorting={sorting} className=" p-1">
          {gettext("Name")}
        </SortableHeader>
        <SortableHeader column="description" sorting={sorting} className="d-none d-md-table-cell">
          {gettext("Description")}
        </SortableHeader>
        <SortableHeader column="tags" sorting={sorting} className="">
          {gettext("Tags")}
        </SortableHeader>
        <SortableHeader column="owner" sorting={sorting} className="d-none d-xl-table-cell">
          {gettext("Owner")}
        </SortableHeader>
        <SortableHeader column="resourceScope" sorting={sorting} className="d-none d-xxl-table-cell">
          {gettext("Scope")}
        </SortableHeader>
        <SortableHeader column="lastUsedAt" sorting={sorting} className="d-none d-lg-table-cell width-100">
          {gettext("Last used")}
        </SortableHeader>
        <SortableHeader column="expiresAt" sorting={sorting} className="d-none d-lg-table-cell width-100">
          {gettext("Expires")}
        </SortableHeader>
        <SortableHeader column="createdAt" sorting={sorting} className="d-none d-xl-table-cell width-100">
          {gettext("Created")}
        </SortableHeader>
        <SortableHeader column="updatedAt" sorting={sorting} className="d-none d-xxl-table-cell width-100">
          {gettext("Updated")}
        </SortableHeader>
        <SortableHeader column="isActive" sorting={sorting} className="d-none d-md-table-cell">
          {gettext("Status")}
        </SortableHeader>
        <th className="">{gettext("Operations")}</th>
      </tr>
    </thead>
  );
};

/**
 * CreatedDate and UpdatedDate
 *
 * Format a row's creation date, and its last update relative to its creation.
 */
const CreatedDate = ({ date }: { date: string }) => {
  return <span>{formatDateTime(date, "date")}</span>;
};

const UpdatedDate = ({ date, createdAt }: { date: string; createdAt: string }) => {
  return <span>{formatDateTime(date, "relative", createdAt)}</span>;
};

/** When a key was last used, how long ago, with the date and time in its title; or never. */
const LastUsed = ({ date }: { date: string | null }) => {
  if (!date) return <span className="text-muted">{gettext("Never")}</span>;
  const exact = new Date(date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  return <span title={exact}>{formatDateTime(date, "relative", new Date().toISOString())}</span>;
};

/** When a key expires; or never. */
const Expires = ({ date }: { date: string | null }) => {
  if (!date) return <span className="text-muted">{gettext("Never")}</span>;
  return <span>{formatDateTime(date, "date")}</span>;
};

/**
 * AuthTokenRow
 *
 * Renders a single authtoken as a table row, displaying its details and action toolbar.
 *
 * @param authtoken - The authtoken object to display.
 * @param sessionContext - Session context for actions.
 * @param onRequery - Callback to refresh authtoken data after an action.
 */
const AuthTokenRow = React.memo(function AuthTokenRow({
  authtoken,
  sessionContext,
  onRequery,
  filtering,
}: {
  authtoken: AuthToken;
  sessionContext: SessionContext;
  onRequery: () => void;
  filtering?: Filtering;
}) {
  return (
    <tr className="" key={authtoken.id}>
      {/* Name */}
      <td className="p-1 m-0">
        {/* the row opens the authtoken's detail: see TabbedListView. */}
        <span className="fw-semibold text-gray-900">{authtoken.name}</span>
      </td>
      {/* Description */}
      <td className="d-none d-md-table-cell">{authtoken.description}</td>
      {/* Tags: a tag narrows the list to the keys with it */}
      <td className="">
        <TagChips tags={authtoken.tags} filtering={filtering} />
      </td>
      {/* Owner */}
      <td className="d-none d-xl-table-cell">{authtoken.userProfile?.user?.username}</td>
      {/* Scope: the one resource that the key may call, or the whole api */}
      <td className="d-none d-xxl-table-cell">
        {authtoken.resourceScope ? (
          <code className="authtoken-list-scope">{authtoken.resourceScope}</code>
        ) : (
          <span className="text-muted">{gettext("Whole api")}</span>
        )}
      </td>
      {/* Last used */}
      <td className="d-none d-lg-table-cell width-100">
        <LastUsed date={authtoken.lastUsedAt} />
      </td>
      {/* Expires */}
      <td className="d-none d-lg-table-cell width-100">
        <Expires date={authtoken.expiresAt} />
      </td>
      {/* Created Date */}
      <td className="d-none d-xl-table-cell width-100">
        <CreatedDate date={authtoken.createdAt} />
      </td>
      {/* Updated Date */}
      <td className="d-none d-xxl-table-cell width-100">
        <UpdatedDate date={authtoken.updatedAt} createdAt={authtoken.createdAt} />
      </td>
      {/* Status */}
      <td className="d-none d-md-table-cell ">
        <StatusBar authtoken={authtoken} />
      </td>
      {/* Actions */}
      <td className="text-end ">
        <Toolbar sessionContext={sessionContext} authtoken={authtoken} onRequery={onRequery} />
      </td>
    </tr>
  );
});

/**
 * The columns of the table's skeleton rows, while the list loads: the class names of each column's cells, so
 * that a column hidden at a width is hidden in the skeleton too. See SkeletonRows in @smarter/common.
 */
const SKELETON_COLUMNS: SkeletonColumn[] = [
  "p-1 m-0", // Name
  { className: "d-none d-md-table-cell", shape: "paragraph" }, // Description
  "", // Tags
  "d-none d-xl-table-cell", // Owner
  "d-none d-xxl-table-cell", // Scope
  "d-none d-lg-table-cell width-100", // Last used
  "d-none d-lg-table-cell width-100", // Expires
  "d-none d-xl-table-cell width-100", // Created Date
  "d-none d-xxl-table-cell width-100", // Updated Date
  "d-none d-md-table-cell", // Status
  "text-end", // Actions
];

/**
 * ChunkedRows
 *
 * Incrementally renders authtoken rows in chunks to avoid UI blocking.
 * Uses requestIdleCallback (if available) or setTimeout as a fallback to schedule rendering.
 *
 * @param authtokens - Array of authtoken objects to render.
 * @param sessionContext - Session context for actions.
 * @param onRequery - Callback to refresh authtoken data.
 * @param filtering - The list's tags, which a row's tag chips add to.
 * @param chunkSize - Number of rows to render per chunk (default: 5).
 */
function ChunkedRows({
  authtokens,
  sessionContext,
  onRequery,
  filtering,
  chunkSize = 5,
}: {
  authtokens: AuthToken[];
  sessionContext: SessionContext;
  onRequery: () => void;
  filtering?: Filtering;
  chunkSize?: number;
}) {
  const [visibleCount, setVisibleCount] = useState(chunkSize);

  useEffect(() => {
    if (visibleCount >= authtokens.length) return;
    const next = () => setVisibleCount((c) => Math.min(c + chunkSize, authtokens.length));
    if (window.requestIdleCallback) {
      const idleId = window.requestIdleCallback(next);
      return () => window.cancelIdleCallback(idleId);
    }
    const timeoutId = setTimeout(next, 0);
    return () => clearTimeout(timeoutId);
  }, [visibleCount, authtokens.length, chunkSize]);
  return (
    <>
      {authtokens.slice(0, visibleCount).map((authtoken) => (
        <AuthTokenRow
          key={authtoken.id}
          authtoken={authtoken}
          sessionContext={sessionContext}
          onRequery={onRequery}
          filtering={filtering}
        />
      ))}
    </>
  );
}

/**
 * ListView
 *
 * Main component for displaying a responsive, table-based list of authtoken resources.
 * Handles loading state with skeleton rows and incremental rendering for large lists.
 *
 * @param isLoading - Whether the authtoken data is loading (shows skeleton rows if true).
 * @param ghostRows - Number of skeleton rows to display while loading.
 * @param sessionContext - Authentication and API context for actions.
 * @param authtokens - Array of authtoken objects to display.
 * @param onRequery - Callback to refresh authtoken data.
 * @param sorting - The sort of the list, which its sortable column headers change.
 * @param filtering - The list's tags and annotations, which a row's tag chips add to.
 */
export function ListView({
  isLoading,
  ghostRows,
  sessionContext,
  objects,
  onRequery,
  sorting,
  filtering,
}: AuthTokenListViewProps) {
  console.debug(
    `${loggerPrefix} ListView() Rendering ListView - {isLoading: ${isLoading}, ghostRows: ${ghostRows}, objects length: ${Array.isArray(objects) ? objects.length : "N/A"}}`,
  );
  return (
    <div className="table-responsive authtoken-list-table-wrap ps-3 pe-3">
      <table className="table table-striped table-hover align-middle border">
        <TableHeader sorting={sorting} />
        <tbody>
          {isLoading ? (
            <SkeletonRows count={ghostRows} columns={SKELETON_COLUMNS} />
          ) : (
            <ChunkedRows
              authtokens={objects}
              sessionContext={sessionContext}
              onRequery={onRequery}
              filtering={filtering}
            />
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ListView;
