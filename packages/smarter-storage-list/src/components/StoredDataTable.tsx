/**
 * The table of either list: a row for each Database or FileStore, with its status, how full it is and when its data is
 * deleted. Choosing a row opens its detail (see TabbedListView in @smarter/common).
 */
import {
  gettext,
  SkeletonRows,
  SortableHeader,
  type ListViewBaseProps,
  type SessionContext,
  type SkeletonColumn,
} from "@smarter/common";
import type { ComponentType } from "react";

import { formatDay } from "../lib/format";
import type { StoredData } from "../lib/Types";
import { StatusBadge } from "./StatusBadge";
import { Usage } from "./Usage";

/** The cells of a row while the list loads, with the columns' own classes. */
const SKELETON_COLUMNS: SkeletonColumn[] = [
  "",
  { className: "d-none d-lg-table-cell", shape: "paragraph" },
  "",
  "",
  "d-none d-md-table-cell",
  "text-end",
];

export interface StoredDataTableProps<T extends StoredData> extends ListViewBaseProps<T, SessionContext> {
  Toolbar: ComponentType<{ sessionContext: SessionContext; object: T; onRequery: () => void }>;
}

export function StoredDataTable<T extends StoredData>({
  isLoading,
  ghostRows,
  sessionContext,
  objects,
  onRequery,
  sorting,
  Toolbar,
}: StoredDataTableProps<T>) {
  return (
    <div className="table-responsive ps-3 pe-3">
      <table className="table table-striped table-hover align-middle border">
        <thead className="table-light border-bottom-2">
          <tr>
            <SortableHeader column="name" sorting={sorting}>
              {gettext("Name")}
            </SortableHeader>
            <SortableHeader column="description" sorting={sorting} className="d-none d-lg-table-cell">
              {gettext("Description")}
            </SortableHeader>
            <SortableHeader column="status" sorting={sorting}>
              {gettext("Status")}
            </SortableHeader>
            <SortableHeader column="sizeBytes" sorting={sorting}>
              {gettext("Space used")}
            </SortableHeader>
            <th className="d-none d-md-table-cell">{gettext("Data is deleted")}</th>
            <th>{gettext("Operations")}</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <SkeletonRows count={ghostRows} columns={SKELETON_COLUMNS} />
          ) : (
            objects.map((object) => (
              <tr key={object.id}>
                <td>
                  <span className="fw-semibold text-gray-900">{object.name}</span>
                </td>
                <td className="d-none d-lg-table-cell">{object.description}</td>
                <td>
                  <StatusBadge stored={object} />
                </td>
                <td>
                  <Usage stored={object} />
                </td>
                <td className="d-none d-md-table-cell">
                  {object.deletesOn ? formatDay(object.deletesOn) : gettext("Never")}
                </td>
                <td className="text-end">
                  <Toolbar sessionContext={sessionContext} object={object} onRequery={onRequery} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
