/**
 * The tree of an architecture, on its dotted canvas, with a toolbar: how many resources it has, and buttons that expand,
 * collapse and reload it. The Workbench's Architecture tab shows an LLMClient's, and App Builder a whole app's. It goes
 * inside of an element with the class smarter-architecture, which has its colors.
 */
import { useState } from "react";
import { gettext, interpolate, ngettext } from "@smarter/common";
import {
  branchIds,
  countResources,
  depth,
  ResourceTree,
  type NodeId,
  type ResourceTreeNode,
} from "@smarter.sh/ui-widgets";

import { DOCS_URLS } from "../lib/const";
import "../styles.css";

export interface ArchitectureCanvasProps {
  tree: ResourceTreeNode;
  /** The tree's accessible name. Defaults to an LLMClient's. */
  label?: string;
  /** Fetches the tree again. Without it, there is no Reload button. */
  onReload?: () => void;
}

export default function ArchitectureCanvas({ tree, label, onReload }: ArchitectureCanvasProps) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<NodeId>>(() => new Set());
  const branches = branchIds(tree);
  const resources = countResources(tree);
  const levels = depth(tree);

  const toggle = (id: NodeId) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section className="architecture-canvas">
      <div className="architecture-toolbar d-flex flex-wrap align-items-center gap-3 mb-6">
        <div className="fs-7 text-gray-600 me-auto" role="status">
          {interpolate(ngettext("%(count)s resource", "%(count)s resources", resources), { count: resources })}
          {" · "}
          {interpolate(ngettext("%(count)s level deep", "%(count)s levels deep", levels), { count: levels })}
        </div>
        {branches.length > 0 && (
          <>
            <button
              type="button"
              className="btn btn-sm btn-light"
              disabled={collapsed.size === 0}
              onClick={() => setCollapsed(new Set())}
            >
              <i className="ki-outline ki-plus-square fs-5" aria-hidden="true" />
              {gettext("Expand all")}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light"
              disabled={collapsed.size === branches.length}
              onClick={() => setCollapsed(new Set(branches))}
            >
              <i className="ki-outline ki-minus-square fs-5" aria-hidden="true" />
              {gettext("Collapse all")}
            </button>
          </>
        )}
        {onReload && (
          <button
            type="button"
            className="btn btn-sm btn-light-primary"
            onClick={onReload}
            title={gettext("Fetch the tree again, after a manifest was changed")}
          >
            <i className="ki-outline ki-arrows-circle fs-5" aria-hidden="true" />
            {gettext("Reload")}
          </button>
        )}
      </div>
      <ResourceTree tree={tree} label={label} collapsed={collapsed} onToggle={toggle} />
      <p className="architecture-footnote fs-8 text-gray-500 mt-8 mb-0">
        <i className="ki-outline ki-lock-3 fs-7 me-1" aria-hidden="true" />
        {gettext("A locked card is a resource that you can't read, such as another account's.")}{" "}
        <a href={DOCS_URLS.ownership} target="_blank" rel="noopener noreferrer">
          {gettext("Who owns a resource, and who may read it")}
        </a>
      </p>
    </section>
  );
}
