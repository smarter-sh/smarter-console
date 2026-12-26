/**
 * The Explorer: the tree of the app's folders and files, as a code editor shows it. A file opens in the editor beside it.
 * A name's color, and the letter or the dot after it, say how its manifests compare with the platform.
 */
import { gettext } from "@smarter/common";
import { useMemo, useState } from "react";

import type { AppFileItem } from "../contract.gen";
import { useLive } from "../lib/live";
import { changeOf, fileIcon, fileTree, holdsFile, type Change, type FileNode } from "../lib/fileTree";

/** The folders that are open at first: those of the app itself, rather than of its tools. */
const OPEN_FOLDERS = ["docs", "src"];

/** The letter after a file's name, as in a code editor, and what it means. */
function markOf(change: Change): { letter: string; label: string } | null {
  // Translators: the letters are those of a code editor: new, modified, deleted.
  if (change === "new") return { letter: "N", label: gettext("New: not on the platform yet") };
  if (change === "modified") return { letter: "M", label: gettext("Modified since it was applied to the platform") };
  if (change === "deleted") return { letter: "D", label: gettext("Deleted here, and still on the platform") };
  return null;
}

interface BranchProps {
  nodes: FileNode[];
  openFolders: Set<string>;
  selected: string;
  onFolder: (path: string) => void;
  onFile: (path: string) => void;
}

/** A folder's name, which opens and closes it, and what it holds. */
function Folder({ node, ...branch }: Omit<BranchProps, "nodes"> & { node: FileNode }) {
  const { name, path, children } = node;
  const isOpen = branch.openFolders.has(path);
  const change = changeOf(node);
  const { changedFiles } = useLive();
  // a closed folder lights up for the files that it hides.
  const hasJustChanged = !isOpen && holdsFile(node, changedFiles);
  return (
    <li>
      <button
        type="button"
        aria-expanded={isOpen}
        title={path}
        data-change={change || undefined}
        data-just-changed={hasJustChanged || undefined}
        onClick={() => branch.onFolder(path)}
      >
        <i className={`bi ${isOpen ? "bi-chevron-down" : "bi-chevron-right"}`} aria-hidden="true" />
        <i className="bi bi-folder-fill smarter-app-builder-folder-icon" aria-hidden="true" />
        <span className="smarter-app-builder-file-name">{name}</span>
        {change && <span className="smarter-app-builder-change-dot" aria-hidden="true" />}
      </button>
      {isOpen && <Branch nodes={children} {...branch} />}
    </li>
  );
}

/** A file's name, which opens it, unless it was deleted. */
function File({ node, selected, onFile }: { node: FileNode } & Pick<BranchProps, "selected" | "onFile">) {
  const { name, path } = node;
  const change = changeOf(node);
  const mark = markOf(change);
  const { changedFiles } = useLive();
  const hasJustChanged = holdsFile(node, changedFiles);
  return (
    <li>
      <button
        type="button"
        aria-current={path === selected ? "true" : undefined}
        title={mark ? `${path}: ${mark.label}` : path}
        data-change={change || undefined}
        data-just-changed={hasJustChanged || undefined}
        disabled={change === "deleted"}
        onClick={() => onFile(path)}
      >
        <i className={`bi ${fileIcon(name)} smarter-app-builder-file-icon`} aria-hidden="true" />
        <span className="smarter-app-builder-file-name">{name}</span>
        {mark && (
          <span className="smarter-app-builder-file-mark" role="img" aria-label={mark.label}>
            {mark.letter}
          </span>
        )}
      </button>
    </li>
  );
}

/** The folders and files of one folder. */
function Branch({ nodes, ...branch }: BranchProps) {
  return (
    <ul>
      {nodes.map((node) =>
        node.file ? (
          <File key={node.path} node={node} selected={branch.selected} onFile={branch.onFile} />
        ) : (
          <Folder key={node.path} node={node} {...branch} />
        ),
      )}
    </ul>
  );
}

export interface FileTreeProps {
  /** The app's name, which is that of the tree's first folder. */
  name: string;
  files: AppFileItem[];
  /** The path of the file that the editor shows, or empty. */
  selected: string;
  onOpen: (path: string) => void;
}

export function FileTree({ name, files, selected, onOpen }: FileTreeProps) {
  // the app itself is the tree's first folder, and is open.
  const root = useMemo<FileNode>(() => ({ name, path: "", file: null, children: fileTree(files) }), [name, files]);
  const [openFolders, setOpenFolders] = useState(() => new Set(["", ...OPEN_FOLDERS]));

  const toggleFolder = (path: string) => {
    setOpenFolders((previous) => {
      const next = new Set(previous);
      if (!next.delete(path)) next.add(path);
      return next;
    });
  };

  return (
    <nav className="smarter-app-builder-tree" aria-label={gettext("Files")}>
      <Branch nodes={[root]} openFolders={openFolders} selected={selected} onFolder={toggleFolder} onFile={onOpen} />
      {files.length === 0 && (
        <p className="smarter-app-builder-empty">
          {gettext("The app's files appear here as soon as App Builder has prepared them.")}
        </p>
      )}
    </nav>
  );
}
