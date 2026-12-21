/**
 * ListView
 *
 * Renders a responsive, table-based list of catalog resources with key details and actions.
 * Features:
 * - Displays catalog information in a styled table with columns for name, dates, description, currency, number of items, and actions.
 * - Integrates Toolbar for per-catalog actions (open, edit, clone, rename, delete).
 * - Formats dates and status using shared utilities.
 * - Shows skeleton (ghost) rows while loading, and supports incremental rendering for large lists.
 *
 * Props:
 * @param isLoading - Whether the catalog data is loading (shows skeleton rows if true).
 * @param ghostRows - Number of skeleton rows to display while loading.
 * @param sessionContext - Authentication and API context for actions.
 * @param catalogs - Array of catalog objects to display.
 * @param onRequery - Callback to refresh catalog data.
 *
 * Usage:
 * <ListView
 *   sessionContext={sessionContext}
 *   catalogs={catalogs}
 *   isLoading={isLoading}
 *   ghostRows={ghostRows}
 *   onRequery={onRequery}
 * />
 *
 * Intended for views where catalogs are presented in a list/table format.
 */
import React, { useState, useEffect } from "react";

import { formatDateTime, gettext, SkeletonRows, SortableHeader } from "@smarter/common";
import type { SessionContext, SkeletonColumn, Sorting } from "@smarter/common";

import type { Catalog, CatalogListViewProps } from "../../lib/Types";
import { Toolbar } from "../Toolbar";
import { loggerPrefix } from "../../lib/const";

import "./styles.css";

/**
 * TableHeader
 *
 * Renders the table header row for the catalog list, including column titles for all displayed fields.
 * Its sortable columns sort the list, with the list api (see SortableHeader).
 */
const TableHeader = ({ sorting }: { sorting?: Sorting }) => {
  return (
    <thead className="table-light border-bottom-2">
      <tr className="">
        <SortableHeader column="name" sorting={sorting} className=" p-1">
          {gettext("Name")}
        </SortableHeader>
        <SortableHeader column="createdAt" sorting={sorting} className="d-none d-lg-table-cell width-100">
          {gettext("Created")}
        </SortableHeader>
        <SortableHeader column="updatedAt" sorting={sorting} className="d-none d-lg-table-cell width-100">
          {gettext("Updated")}
        </SortableHeader>
        <SortableHeader column="description" sorting={sorting} className="">
          {gettext("Description")}
        </SortableHeader>
        <SortableHeader column="currency" sorting={sorting} className="">
          {gettext("Currency")}
        </SortableHeader>
        <th className="d-none d-md-table-cell text-end">{gettext("Items")}</th>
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

const UpdatedDate = ({ date, createdAt }: { date: string | null; createdAt: string }) => {
  return <span>{formatDateTime(date, "relative", createdAt)}</span>;
};

/**
 * CatalogRow
 *
 * Renders a single catalog as a table row, displaying its details and action toolbar.
 *
 * @param catalog - The catalog object to display.
 * @param sessionContext - Session context for actions.
 * @param onRequery - Callback to refresh catalog data after an action.
 */
const CatalogRow = React.memo(function CatalogRow({
  catalog,
  sessionContext,
  onRequery,
}: {
  catalog: Catalog;
  sessionContext: SessionContext;
  onRequery: () => void;
}) {
  return (
    <tr className="" key={catalog.id}>
      {/* Name */}
      <td className="p-1 m-0">
        {/* the row opens the catalog's detail: see TabbedListView. */}
        <span className="fw-semibold text-gray-900">{catalog.name}</span>
      </td>
      {/* Created Date */}
      <td className="d-none d-lg-table-cell width-100">
        <CreatedDate date={catalog.createdAt} />
      </td>
      {/* Updated Date */}
      <td className="d-none d-lg-table-cell width-100">
        <UpdatedDate date={catalog.updatedAt} createdAt={catalog.createdAt} />
      </td>
      {/* Description */}
      <td className="">{catalog.description}</td>
      {/* Currency */}
      <td className="">{catalog.currency}</td>
      {/* Items */}
      <td className="d-none d-md-table-cell text-end">{catalog.itemCount}</td>
      {/* Actions */}
      <td className="text-end ">
        <Toolbar sessionContext={sessionContext} catalog={catalog} onRequery={onRequery} />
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
  "d-none d-lg-table-cell width-100", // Created Date
  "d-none d-lg-table-cell width-100", // Updated Date
  { className: "", shape: "paragraph" }, // Description
  "", // Currency
  "d-none d-md-table-cell text-end", // Items
  "text-end", // Actions
];

/**
 * ChunkedRows
 *
 * Incrementally renders catalog rows in chunks to avoid UI blocking.
 * Uses requestIdleCallback (if available) or setTimeout as a fallback to schedule rendering.
 *
 * @param catalogs - Array of catalog objects to render.
 * @param sessionContext - Session context for actions.
 * @param onRequery - Callback to refresh catalog data.
 * @param chunkSize - Number of rows to render per chunk (default: 5).
 */
function ChunkedRows({
  catalogs,
  sessionContext,
  onRequery,
  chunkSize = 5,
}: {
  catalogs: Catalog[];
  sessionContext: SessionContext;
  onRequery: () => void;
  chunkSize?: number;
}) {
  const [visibleCount, setVisibleCount] = useState(chunkSize);

  useEffect(() => {
    if (visibleCount >= catalogs.length) return;
    const next = () => setVisibleCount((c) => Math.min(c + chunkSize, catalogs.length));
    if (window.requestIdleCallback) {
      const idleId = window.requestIdleCallback(next);
      return () => window.cancelIdleCallback(idleId);
    }
    const timeoutId = setTimeout(next, 0);
    return () => clearTimeout(timeoutId);
  }, [visibleCount, catalogs.length, chunkSize]);
  return (
    <>
      {catalogs.slice(0, visibleCount).map((catalog) => (
        <CatalogRow key={catalog.id} catalog={catalog} sessionContext={sessionContext} onRequery={onRequery} />
      ))}
    </>
  );
}

/**
 * ListView
 *
 * Main component for displaying a responsive, table-based list of catalog resources.
 * Handles loading state with skeleton rows and incremental rendering for large lists.
 *
 * @param isLoading - Whether the catalog data is loading (shows skeleton rows if true).
 * @param ghostRows - Number of skeleton rows to display while loading.
 * @param sessionContext - Authentication and API context for actions.
 * @param catalogs - Array of catalog objects to display.
 * @param onRequery - Callback to refresh catalog data.
 * @param sorting - The sort of the list, which its sortable column headers change.
 */
export function ListView({ isLoading, ghostRows, sessionContext, objects, onRequery, sorting }: CatalogListViewProps) {
  console.debug(
    `${loggerPrefix} ListView() Rendering ListView - {isLoading: ${isLoading}, ghostRows: ${ghostRows}, objects length: ${Array.isArray(objects) ? objects.length : "N/A"}}`,
  );
  return (
    <div className="table-responsive catalog-list-table-wrap ps-3 pe-3">
      <table className="table table-striped table-hover align-middle border">
        <TableHeader sorting={sorting} />
        <tbody>
          {isLoading ? (
            <SkeletonRows count={ghostRows} columns={SKELETON_COLUMNS} />
          ) : (
            <ChunkedRows catalogs={objects} sessionContext={sessionContext} onRequery={onRequery} />
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ListView;
