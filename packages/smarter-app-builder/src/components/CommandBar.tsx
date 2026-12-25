/**
 * The title bar at the top of a project's page: the way back, the app's name, and the commands, in groups with a line
 * between them: the tour, the folder's and git's, those of the app itself, and Apply, the one that the page is for. Each has its dialog.
 */
import { gettext, type SessionContext } from "@smarter/common";
import { useState } from "react";

import type { AppFolder, AppProjectDetail } from "../contract.gen";
import { manifestsToApply } from "../lib/apps";
import { ApplyDialog } from "./ApplyDialog";
import { DeboardDialog } from "./DeboardDialog";
import { DeleteDialog, ForgetDialog, RenameDialog } from "./dialogs";
import { GitDialog, type GitCommand } from "./GitDialog";

type DialogCommand = GitCommand | "rename" | "forget" | "delete" | "deboard" | "apply";
type Command = "tour" | "folder" | DialogCommand;

interface CommandButton {
  key: Command;
  label: string;
  title: string;
  icon: string;
}

export interface CommandBarProps {
  sessionContext: SessionContext;
  detail: AppProjectDetail;
  /** Leaves for the list of projects. */
  onClose: () => void;
  /** Starts App Builder's tour. */
  onTour: () => void;
  /** Opens the page that connects a folder. */
  onFolder: () => void;
}

/** The commands, group by group. */
function commandGroups(folder: AppFolder): CommandButton[][] {
  return [
    [
      {
        key: "tour",
        label: gettext("Tour"),
        title: gettext("What App Builder is, and how to use it"),
        icon: "bi-signpost-2",
      },
    ],
    [
      {
        key: "folder",
        label: folder.isConnected ? folder.name : gettext("Connect a folder"),
        title: folder.isConnected
          ? gettext("Your app's folder on your computer is connected")
          : gettext("Keep your app in a folder on your own computer too"),
        icon: folder.isConnected ? "bi-folder-check" : "bi-folder-symlink",
      },
      {
        key: "pull",
        label: gettext("Pull"),
        title: gettext("Get the changes that are on GitHub"),
        icon: "bi-cloud-download",
      },
      {
        key: "commit",
        label: gettext("Commit"),
        title: gettext("Save a version of the app's files in git"),
        icon: "bi-check2",
      },
      { key: "push", label: gettext("Push"), title: gettext("Send your commits to GitHub"), icon: "bi-cloud-upload" },
    ],
    [
      { key: "rename", label: gettext("Rename"), title: gettext("Rename this app"), icon: "bi-pencil" },
      {
        key: "forget",
        label: gettext("Forget"),
        title: gettext("Delete this conversation for good, and keep the app"),
        icon: "bi-eraser",
      },
      {
        key: "deboard",
        label: gettext("Deboard"),
        title: gettext("Take this app and its data out of Smarter"),
        icon: "bi-box-arrow-right",
      },
      {
        key: "delete",
        label: gettext("Delete"),
        title: gettext("Delete this app and everything in it"),
        icon: "bi-trash",
      },
    ],
    [
      {
        key: "apply",
        label: gettext("Apply"),
        title: gettext("Create your app on the platform, or update it there"),
        icon: "bi-rocket-takeoff",
      },
    ],
  ];
}

export function CommandBar({ sessionContext, detail, onClose, onTour, onFolder }: CommandBarProps) {
  const [dialog, setDialog] = useState<DialogCommand | null>(null);
  const { project } = detail;
  const onCancel = () => setDialog(null);
  const dialogProps = { sessionContext, project, onCancel };
  const waiting = manifestsToApply(detail).length;
  const onConnect = () => {
    setDialog(null);
    onFolder();
  };
  const run = (command: Command) => {
    if (command === "tour") onTour();
    else if (command === "folder") onFolder();
    else setDialog(command);
  };
  // the folder's button stands out until a folder is connected.
  const className = (command: Command) => {
    const name = command === "folder" && !detail.folder.isConnected ? "connect" : command;
    return `smarter-app-builder-command-${name}`;
  };
  return (
    <header className="smarter-app-builder-bar">
      <button type="button" onClick={onClose}>
        <i className="bi bi-arrow-left" aria-hidden="true" /> {gettext("All apps")}
      </button>
      <h1 title={project.description || undefined}>
        <span>{project.name}</span>
      </h1>
      <div role="toolbar" aria-label={gettext("Commands")}>
        {commandGroups(detail.folder).map((group) => (
          <div key={group[0].key} className="smarter-app-builder-commands">
            {group.map(({ key, label, title, icon }) => (
              <button key={key} type="button" title={title} className={className(key)} onClick={() => run(key)}>
                <i className={`bi ${icon}`} aria-hidden="true" /> {label}
                {key === "apply" && waiting > 0 && (
                  <span className="smarter-app-builder-count" aria-hidden="true">
                    {waiting}
                  </span>
                )}
              </button>
            ))}
          </div>
        ))}
      </div>
      {dialog === "rename" && <RenameDialog {...dialogProps} />}
      {dialog === "forget" && <ForgetDialog {...dialogProps} />}
      {dialog === "delete" && <DeleteDialog {...dialogProps} onDeleted={onClose} />}
      {dialog === "apply" && <ApplyDialog sessionContext={sessionContext} detail={detail} onClose={onCancel} />}
      {(dialog === "pull" || dialog === "commit" || dialog === "push") && (
        <GitDialog
          sessionContext={sessionContext}
          detail={detail}
          command={dialog}
          onClose={onCancel}
          onConnect={onConnect}
        />
      )}
      {dialog === "deboard" && (
        <DeboardDialog sessionContext={sessionContext} detail={detail} onClose={onCancel} onConnect={onConnect} />
      )}
    </header>
  );
}
