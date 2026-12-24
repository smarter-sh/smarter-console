/**
 * The activity bar, the column of icons at the left edge, and the side bar that shows the view which they choose: the
 * Explorer, the requirements and decisions, or, once the app needs any, its passwords and keys. Below them is the guide to
 * git and GitHub, which opens in the editor.
 */
import { gettext, interpolate, type SessionContext } from "@smarter/common";

import type { AppProjectDetail } from "../contract.gen";
import { viewLabel, type View } from "../lib/views";
import { FileTree } from "./FileTree";
import { RecordsPanel } from "./RecordsPanel";
import { SecretsPanel } from "./SecretsPanel";

const ICONS: Record<View, string> = { explorer: "bi-files", records: "bi-list-check", secrets: "bi-key" };

export interface ActivityBarProps {
  view: View;
  detail: AppProjectDetail;
  onView: (view: View) => void;
  /** Opens the guide to git and GitHub. */
  onGit: () => void;
}

export function ActivityBar({ view, detail, onView, onGit }: ActivityBarProps) {
  const missing = detail.secrets.filter((secret) => !secret.isSaved).length;
  const views: View[] = detail.secrets.length > 0 ? ["explorer", "records", "secrets"] : ["explorer", "records"];
  return (
    <div className="smarter-app-builder-activities" role="toolbar" aria-label={gettext("Views")}>
      {views.map((each) => {
        const count = each === "secrets" ? missing : 0;
        const label = viewLabel(each);
        return (
          <button
            key={each}
            type="button"
            title={label}
            aria-pressed={each === view}
            aria-label={
              count
                ? interpolate(gettext("%(view)s: %(count)s to enter"), { view: label, count: String(count) })
                : label
            }
            onClick={() => onView(each)}
          >
            <i className={`bi ${ICONS[each]}`} aria-hidden="true" />
            {count > 0 && <span className="smarter-app-builder-badge">{count}</span>}
          </button>
        );
      })}
      <button type="button" title={gettext("Git and GitHub")} aria-label={gettext("Git and GitHub")} onClick={onGit}>
        <i className="bi bi-git" aria-hidden="true" />
      </button>
    </div>
  );
}

export interface SideBarProps {
  sessionContext: SessionContext;
  view: View;
  detail: AppProjectDetail;
  /** The path of the file that the editor shows, or empty. */
  selected: string;
  onOpenFile: (path: string) => void;
}

export function SideBar({ sessionContext, view, detail, selected, onOpenFile }: SideBarProps) {
  const { project, files, records, secrets } = detail;
  const label = viewLabel(view);
  return (
    <section className="smarter-app-builder-side smarter-app-builder-panel" aria-label={label}>
      <h2>{label}</h2>
      {/* the view scrolls, so the keyboard must reach it. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="smarter-app-builder-side-view" tabIndex={0}>
        {view === "explorer" && <FileTree name={project.name} files={files} selected={selected} onOpen={onOpenFile} />}
        {view === "records" && (
          <div className="smarter-app-builder-side-text">
            <RecordsPanel records={records} />
          </div>
        )}
        {view === "secrets" && (
          <div className="smarter-app-builder-side-text">
            <SecretsPanel sessionContext={sessionContext} projectId={project.id} secrets={secrets} />
          </div>
        )}
      </div>
    </section>
  );
}
