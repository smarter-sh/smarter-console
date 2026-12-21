/**
 * ListView
 *
 * Renders a responsive, table-based list of interview resources with key details and actions.
 * Features:
 * - Displays interview information in a styled table with columns for name, dates, description, mode, number of steps, and actions.
 * - Integrates Toolbar for per-interview actions (open, edit, clone, rename, delete).
 * - Formats dates and status using shared utilities.
 * - Shows skeleton (ghost) rows while loading, and supports incremental rendering for large lists.
 *
 * Props:
 * @param isLoading - Whether the interview data is loading (shows skeleton rows if true).
 * @param ghostRows - Number of skeleton rows to display while loading.
 * @param sessionContext - Authentication and API context for actions.
 * @param interviews - Array of interview objects to display.
 * @param onRequery - Callback to refresh interview data.
 *
 * Usage:
 * <ListView
 *   sessionContext={sessionContext}
 *   interviews={interviews}
 *   isLoading={isLoading}
 *   ghostRows={ghostRows}
 *   onRequery={onRequery}
 * />
 *
 * Intended for views where interviews are presented in a list/table format.
 */
import React, { useState, useEffect } from "react";

import { formatDateTime, gettext, SkeletonRows, SortableHeader } from "@smarter/common";
import type { SessionContext, SkeletonColumn, Sorting } from "@smarter/common";

import type { Interview, InterviewListViewProps } from "../../lib/Types";
import { Toolbar } from "../Toolbar";
import { loggerPrefix, modeLabel } from "../../lib/const";

import "./styles.css";

/**
 * TableHeader
 *
 * Renders the table header row for the interview list, including column titles for all displayed fields.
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
        <SortableHeader column="mode" sorting={sorting} className="">
          {gettext("Mode")}
        </SortableHeader>
        <th className="d-none d-md-table-cell text-end">{gettext("Steps")}</th>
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
 * InterviewRow
 *
 * Renders a single interview as a table row, displaying its details and action toolbar.
 *
 * @param interview - The interview object to display.
 * @param sessionContext - Session context for actions.
 * @param onRequery - Callback to refresh interview data after an action.
 */
const InterviewRow = React.memo(function InterviewRow({
  interview,
  sessionContext,
  onRequery,
}: {
  interview: Interview;
  sessionContext: SessionContext;
  onRequery: () => void;
}) {
  return (
    <tr className="" key={interview.id}>
      {/* Name */}
      <td className="p-1 m-0">
        {/* the row opens the interview's detail: see TabbedListView. */}
        <span className="fw-semibold text-gray-900">{interview.name}</span>
      </td>
      {/* Created Date */}
      <td className="d-none d-lg-table-cell width-100">
        <CreatedDate date={interview.createdAt} />
      </td>
      {/* Updated Date */}
      <td className="d-none d-lg-table-cell width-100">
        <UpdatedDate date={interview.updatedAt} createdAt={interview.createdAt} />
      </td>
      {/* Description */}
      <td className="">{interview.description}</td>
      {/* Mode */}
      <td className="">{modeLabel(interview.mode)}</td>
      {/* Steps */}
      <td className="d-none d-md-table-cell text-end">{interview.stepCount}</td>
      {/* Actions */}
      <td className="text-end ">
        <Toolbar sessionContext={sessionContext} interview={interview} onRequery={onRequery} />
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
  "", // Mode
  "d-none d-md-table-cell text-end", // Steps
  "text-end", // Actions
];

/**
 * ChunkedRows
 *
 * Incrementally renders interview rows in chunks to avoid UI blocking.
 * Uses requestIdleCallback (if available) or setTimeout as a fallback to schedule rendering.
 *
 * @param interviews - Array of interview objects to render.
 * @param sessionContext - Session context for actions.
 * @param onRequery - Callback to refresh interview data.
 * @param chunkSize - Number of rows to render per chunk (default: 5).
 */
function ChunkedRows({
  interviews,
  sessionContext,
  onRequery,
  chunkSize = 5,
}: {
  interviews: Interview[];
  sessionContext: SessionContext;
  onRequery: () => void;
  chunkSize?: number;
}) {
  const [visibleCount, setVisibleCount] = useState(chunkSize);

  useEffect(() => {
    if (visibleCount >= interviews.length) return;
    const next = () => setVisibleCount((c) => Math.min(c + chunkSize, interviews.length));
    if (window.requestIdleCallback) {
      const idleId = window.requestIdleCallback(next);
      return () => window.cancelIdleCallback(idleId);
    }
    const timeoutId = setTimeout(next, 0);
    return () => clearTimeout(timeoutId);
  }, [visibleCount, interviews.length, chunkSize]);
  return (
    <>
      {interviews.slice(0, visibleCount).map((interview) => (
        <InterviewRow key={interview.id} interview={interview} sessionContext={sessionContext} onRequery={onRequery} />
      ))}
    </>
  );
}

/**
 * ListView
 *
 * Main component for displaying a responsive, table-based list of interview resources.
 * Handles loading state with skeleton rows and incremental rendering for large lists.
 *
 * @param isLoading - Whether the interview data is loading (shows skeleton rows if true).
 * @param ghostRows - Number of skeleton rows to display while loading.
 * @param sessionContext - Authentication and API context for actions.
 * @param interviews - Array of interview objects to display.
 * @param onRequery - Callback to refresh interview data.
 * @param sorting - The sort of the list, which its sortable column headers change.
 */
export function ListView({
  isLoading,
  ghostRows,
  sessionContext,
  objects,
  onRequery,
  sorting,
}: InterviewListViewProps) {
  console.debug(
    `${loggerPrefix} ListView() Rendering ListView - {isLoading: ${isLoading}, ghostRows: ${ghostRows}, objects length: ${Array.isArray(objects) ? objects.length : "N/A"}}`,
  );
  console.debug(`${loggerPrefix} SessionContext:`, sessionContext);
  console.debug(`${loggerPrefix} Objects:`, objects);
  return (
    <div className="table-responsive interview-list-table-wrap ps-3 pe-3">
      <table className="table table-striped table-hover align-middle border">
        <TableHeader sorting={sorting} />
        <tbody>
          {isLoading ? (
            <SkeletonRows count={ghostRows} columns={SKELETON_COLUMNS} />
          ) : (
            <ChunkedRows interviews={objects} sessionContext={sessionContext} onRequery={onRequery} />
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ListView;
