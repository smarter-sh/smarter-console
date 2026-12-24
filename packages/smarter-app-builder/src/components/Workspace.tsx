/** The app's own windows, beside the chat: the activity bar, the side bar that it chooses the view of, and the editor. */
import { gettext, useSplitter, type SessionContext } from "@smarter/common";
import { useRef, useState, type CSSProperties } from "react";

import type { AppProjectDetail } from "../contract.gen";
import { FOLDER_GUIDE_TAB, GIT_GUIDE_CLOSED_STORAGE_KEY, GIT_GUIDE_TAB, TREE_WIDTH_STORAGE_KEY } from "../lib/const";
import { Editor } from "./Editor";
import type { View } from "../lib/views";
import { ActivityBar, SideBar } from "./SideBar";

export interface WorkspaceProps {
  sessionContext: SessionContext;
  detail: AppProjectDetail;
  /** How often the person asked for the page that connects a folder: it opens each time that this changes. */
  folderRequests: number;
}

export function Workspace({ sessionContext, detail, folderRequests }: WorkspaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, separatorProps } = useSplitter(ref, {
    storageKey: TREE_WIDTH_STORAGE_KEY,
    label: gettext("Resize the side bar"),
    defaultWidth: 30,
    minimumWidth: 15,
    maximumWidth: 60,
  });
  const [view, setView] = useState<View>("explorer");
  // the guide to git opens by itself for a person who is new to making apps, until they close it.
  const [firstTabs] = useState(() =>
    detail.explainsGit && !localStorage.getItem(GIT_GUIDE_CLOSED_STORAGE_KEY) ? [GIT_GUIDE_TAB] : [],
  );
  const [openFiles, setOpenFiles] = useState<string[]>(firstTabs);
  const [selected, setSelected] = useState(firstTabs.at(0) ?? "");

  const openFile = (path: string) => {
    setOpenFiles((previous) => (previous.includes(path) ? previous : [...previous, path]));
    setSelected(path);
  };
  const closeFile = (path: string) => {
    if (path === GIT_GUIDE_TAB) localStorage.setItem(GIT_GUIDE_CLOSED_STORAGE_KEY, "true");
    const remaining = openFiles.filter((each) => each !== path);
    setOpenFiles(remaining);
    if (selected === path) setSelected(remaining.at(-1) ?? "");
  };

  // the design opens by itself as soon as App Builder has written it, and stays closed once the person closes it.
  const hasDesign = detail.design !== "";
  const [hadDesign, setHadDesign] = useState(false);
  if (hasDesign && !hadDesign) {
    setHadDesign(true);
    openFile(detail.designPath);
  }

  const [seenFolderRequests, setSeenFolderRequests] = useState(folderRequests);
  if (folderRequests !== seenFolderRequests) {
    setSeenFolderRequests(folderRequests);
    openFile(FOLDER_GUIDE_TAB);
  }

  return (
    <>
      <ActivityBar view={view} detail={detail} onView={setView} onGit={() => openFile(GIT_GUIDE_TAB)} />
      <div
        className="smarter-app-builder-workspace"
        ref={ref}
        style={{ "--smarter-app-builder-side-width": `${width}%` } as CSSProperties}
      >
        <SideBar
          sessionContext={sessionContext}
          view={view}
          detail={detail}
          selected={selected}
          onOpenFile={openFile}
        />
        <div className="smarter-app-builder-separator" {...separatorProps} />
        <Editor
          sessionContext={sessionContext}
          detail={detail}
          openFiles={openFiles}
          selected={selected}
          onSelect={openFile}
          onClose={closeFile}
          onView={setView}
        />
      </div>
    </>
  );
}
