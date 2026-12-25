/**
 * The editor: the files that are open, each with a tab that closes it. With none open, it shows what the person can open,
 * as VS Code does. A tab may be a guide rather than a file: to git and
 * GitHub (GitGuide.tsx), or to connecting a folder (FolderGuide.tsx).
 */
import { gettext, interpolate, type SessionContext } from "@smarter/common";
import { useId } from "react";

import type { AppProjectDetail } from "../contract.gen";
import { fileIcon, fileName } from "../lib/fileTree";
import { ArchitectureView } from "./ArchitectureView";
import { FileView } from "./FileView";
import { FolderGuide } from "./FolderGuide";
import { GitGuide } from "./GitGuide";
import { FOLDER_GUIDE_TAB, GIT_GUIDE_TAB } from "../lib/const";
import { viewLabel, type View } from "../lib/views";

export interface EditorProps {
  sessionContext: SessionContext;
  detail: AppProjectDetail;
  /** The paths of the open files. */
  openFiles: string[];
  /** The path of the file that is shown, or empty if none is open. */
  selected: string;
  onSelect: (path: string) => void;
  onClose: (path: string) => void;
  onView: (view: View) => void;
}

/** Whether a tab is a guide, rather than a file. */
function isGuide(path: string): boolean {
  return path === GIT_GUIDE_TAB || path === FOLDER_GUIDE_TAB;
}

/** What a tab is called: its file's name, or the guide's title. */
function tabName(path: string): string {
  if (path === FOLDER_GUIDE_TAB) return gettext("Your folder");
  return path === GIT_GUIDE_TAB ? gettext("Git and GitHub") : fileName(path);
}

/** A tab's icon. */
function tabIcon(path: string): string {
  if (path === FOLDER_GUIDE_TAB) return "bi-folder-symlink";
  return path === GIT_GUIDE_TAB ? "bi-git" : fileIcon(fileName(path));
}

/** What the editor shows while no file is open. */
function Welcome({ detail, onSelect, onView }: Pick<EditorProps, "detail" | "onSelect" | "onView">) {
  const { files, designPath, architecturePath, secrets } = detail;
  const hasDesign = files.some(({ path }) => path === designPath);
  const hasArchitecture = files.some(({ path }) => path === architecturePath);
  return (
    <div className="smarter-app-builder-welcome">
      <i className="bi bi-infinity" aria-hidden="true" />
      <ul>
        {hasDesign && (
          <li>
            <button type="button" onClick={() => onSelect(designPath)}>
              <i className="bi bi-markdown-fill" aria-hidden="true" /> {gettext("Open the design")}
            </button>
          </li>
        )}
        {hasArchitecture && (
          <li>
            <button type="button" onClick={() => onSelect(architecturePath)}>
              <i className="bi bi-diagram-3-fill" aria-hidden="true" /> {gettext("Open the architecture")}
            </button>
          </li>
        )}
        <li>
          <button type="button" onClick={() => onView("records")}>
            <i className="bi bi-list-check" aria-hidden="true" /> {viewLabel("records")}
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onSelect(GIT_GUIDE_TAB)}>
            <i className="bi bi-git" aria-hidden="true" /> {gettext("Git and GitHub")}
          </button>
        </li>
        {secrets.length > 0 && (
          <li>
            <button type="button" onClick={() => onView("secrets")}>
              <i className="bi bi-key" aria-hidden="true" /> {viewLabel("secrets")}
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

export function Editor({ sessionContext, detail, openFiles, selected, onSelect, onClose, onView }: EditorProps) {
  const { project, manifests } = detail;
  const id = useId();
  const applyError = manifests.find((manifest) => manifest.path === selected)?.error ?? "";
  return (
    <section className="smarter-app-builder-editor smarter-app-builder-panel" aria-label={gettext("Editor")}>
      {openFiles.length === 0 && <Welcome detail={detail} onSelect={onSelect} onView={onView} />}
      {openFiles.length > 0 && (
        <>
          <div className="smarter-app-builder-tabs" role="tablist" aria-label={gettext("Open files")}>
            {openFiles.map((path, index) => (
              <div key={path} className="smarter-app-builder-tab" role="presentation" data-selected={path === selected}>
                <button
                  type="button"
                  role="tab"
                  id={`${id}-${index}`}
                  aria-selected={path === selected}
                  aria-controls={`${id}-panel`}
                  title={isGuide(path) ? undefined : path}
                  onClick={() => onSelect(path)}
                >
                  <i className={`bi ${tabIcon(path)} smarter-app-builder-file-icon`} aria-hidden="true" />
                  {tabName(path)}
                </button>
                <button
                  type="button"
                  className="smarter-app-builder-tab-close"
                  aria-label={interpolate(gettext("Close %(name)s"), { name: tabName(path) })}
                  onClick={() => onClose(path)}
                >
                  <i className="bi bi-x-lg" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          {!isGuide(selected) && <p className="smarter-app-builder-breadcrumbs">{selected.split("/").join(" › ")}</p>}
          {/* the file scrolls, so the keyboard must reach it. */}
          <div
            id={`${id}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-${openFiles.indexOf(selected)}`}
            tabIndex={0}
            className="smarter-app-builder-document"
          >
            {selected === GIT_GUIDE_TAB && <GitGuide appName={project.name} />}
            {selected === FOLDER_GUIDE_TAB && <FolderGuide sessionContext={sessionContext} folder={detail.folder} />}
            {selected === detail.architecturePath && (
              <ArchitectureView sessionContext={sessionContext} projectId={project.id} updatedAt={project.updatedAt} />
            )}
            {!isGuide(selected) && selected !== detail.architecturePath && (
              <FileView
                key={selected}
                sessionContext={sessionContext}
                projectId={project.id}
                updatedAt={project.updatedAt}
                path={selected}
                applyError={applyError}
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}
