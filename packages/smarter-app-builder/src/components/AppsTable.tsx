/**
 * The signed-in user's apps, as the console's other lists show their resources: a table that is searched and sorted, with
 * each app's operations. The api sends every app, so the browser searches and sorts them.
 */
import {
  formatDateTime,
  formatFromNow,
  gettext,
  interpolate,
  SkeletonRows,
  SortableHeader,
  type SessionContext,
  type SkeletonColumn,
  type Sorting,
} from "@smarter/common";
import { useState, type MouseEvent } from "react";

import type { AppProjectRow } from "../contract.gen";
import { shownApps, SORT_FIELDS } from "../lib/apps";
import { DeleteDialog, RenameDialog } from "./dialogs";

/** An app's status, as people read it. */
function Status({ status }: { status: AppProjectRow["status"] }) {
  const shown = {
    designing: { label: gettext("Designing"), tone: "badge-light-primary" },
    new: { label: gettext("Not applied yet"), tone: "badge-light-warning" },
    modified: { label: gettext("Changes to apply"), tone: "badge-light-warning" },
    applied: { label: gettext("Applied"), tone: "badge-light-success" },
  }[status];
  return <span className={`badge ${shown.tone} text-gray-900`}>{shown.label}</span>;
}

const SKELETON_COLUMNS: SkeletonColumn[] = [
  "p-1 m-0", // Name
  "d-none d-lg-table-cell width-100", // Created
  "width-100", // Last worked on
  { className: "", shape: "paragraph" }, // Description
  "d-none d-lg-table-cell", // Manifests
  "d-none d-md-table-cell", // Status
  "text-end", // Operations
];

export interface AppsTableProps {
  sessionContext: SessionContext;
  apps: AppProjectRow[];
  isLoading: boolean;
  search: string;
  onOpen: (projectId: string) => void;
}

export function AppsTable({ sessionContext, apps, isLoading, search, onOpen }: AppsTableProps) {
  const [ordering, setOrdering] = useState("");
  const [dialog, setDialog] = useState<{ command: "rename" | "delete"; app: AppProjectRow } | null>(null);
  const sorting: Sorting = { ordering, sortFields: [...SORT_FIELDS], onSort: setOrdering };
  const shown = shownApps(apps, search, ordering);
  const close = () => setDialog(null);

  const openRow = (event: MouseEvent, id: string) => {
    // the row's buttons do what they do instead, and a click that ends a selection of text leaves it selected.
    const isControl = event.target instanceof Element && event.target.closest("button");
    if (!isControl && !window.getSelection()?.toString()) onOpen(id);
  };

  return (
    <div className="table-responsive ps-3 pe-3">
      <table className="table table-striped table-hover align-middle border" aria-label={gettext("Your apps")}>
        <thead className="table-light border-bottom-2">
          <tr>
            <SortableHeader column="name" sorting={sorting} className="p-1">
              {gettext("Name")}
            </SortableHeader>
            <SortableHeader column="createdAt" sorting={sorting} className="d-none d-lg-table-cell width-100">
              {gettext("Created")}
            </SortableHeader>
            <SortableHeader column="workedOnAt" sorting={sorting} className="width-100">
              {gettext("Last worked on")}
            </SortableHeader>
            <SortableHeader column="description" sorting={sorting}>
              {gettext("Description")}
            </SortableHeader>
            <th className="d-none d-lg-table-cell">{gettext("Manifests")}</th>
            <SortableHeader column="status" sorting={sorting} className="d-none d-md-table-cell">
              {gettext("Status")}
            </SortableHeader>
            <th>{gettext("Operations")}</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && <SkeletonRows count={4} columns={SKELETON_COLUMNS} />}
          {!isLoading && shown.length === 0 && (
            <tr>
              <td colSpan={SKELETON_COLUMNS.length} className="text-center text-gray-700 py-5">
                {apps.length === 0 ? gettext("You have no apps yet.") : gettext("No app matches your search.")}
              </td>
            </tr>
          )}
          {shown.map((app) => (
            // the whole row opens the app with the mouse, and its name does with the keyboard.
            <tr key={app.id} className="cursor-pointer" onClick={(event) => openRow(event, app.id)}>
              <td className="p-1 m-0">
                <button
                  type="button"
                  className="btn btn-link p-0 fw-semibold text-gray-900 text-start"
                  onClick={() => onOpen(app.id)}
                >
                  {app.name}
                </button>
              </td>
              <td className="d-none d-lg-table-cell width-100">{formatDateTime(app.createdAt, "date")}</td>
              <td className="width-100">{formatFromNow(app.workedOnAt)}</td>
              <td>{app.description}</td>
              <td className="d-none d-lg-table-cell">
                {app.manifests > 0 &&
                  interpolate(gettext("%(applied)s of %(total)s applied"), {
                    applied: app.appliedManifests,
                    total: app.manifests,
                  })}
              </td>
              <td className="d-none d-md-table-cell">
                <Status status={app.status} />
              </td>
              <td className="text-end">
                <div className="toolbar btn-group pe-2" role="group" aria-label={gettext("Actions")}>
                  <button
                    type="button"
                    className="btn btn-icon btn-sm border"
                    title={gettext("Open this app")}
                    onClick={() => onOpen(app.id)}
                  >
                    <i className="bi bi-pencil-square md-blue" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-icon btn-sm border"
                    title={gettext("Rename this app")}
                    onClick={() => setDialog({ command: "rename", app })}
                  >
                    <i className="bi bi-pencil md-blue" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-icon btn-sm border"
                    title={gettext("Delete this app and everything in it")}
                    onClick={() => setDialog({ command: "delete", app })}
                  >
                    <i className="bi bi-trash md-red" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {dialog?.command === "rename" && (
        <RenameDialog sessionContext={sessionContext} project={dialog.app} onCancel={close} />
      )}
      {dialog?.command === "delete" && (
        <DeleteDialog sessionContext={sessionContext} project={dialog.app} onCancel={close} onDeleted={close} />
      )}
    </div>
  );
}
