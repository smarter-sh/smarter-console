/**
 * The toolbar of a file store, in its row and in its detail: @smarter/common's ResourceToolbar, with whole sentences about
 * file stores, so that they translate well.
 */
import { gettext, ResourceToolbar, type SessionContext, type ToolbarMessages } from "@smarter/common";

import type { FileStore } from "../lib/Types";

const messages = (): ToolbarMessages => ({
  editTitle: gettext("Edit: Open the YAML manifest that defines this file store"),
  cloneTitle: gettext("Clone: Make a new, empty file store with the same limit and lifecycle"),
  renameTitle: gettext("Rename: Rename this file store"),
  deleteTitle: gettext("Delete: Delete this file store and its data"),
  deleteForbiddenTitle: gettext(
    "Delete: You can't delete this file store, because FileLibraryPlugins use it, or you don't have permission to delete it",
  ),
  cloneDialogTitle: gettext("Clone File Store"),
  cloneDialogText: gettext("Make a new, empty file store with the limit and the lifecycle of %(name)s."),
  cloneDialogHint: gettext("Provide the new file store's name."),
  renameDialogTitle: gettext("Rename File Store"),
  renameDialogText: gettext("Rename file store %(name)s. Its data stays where it is."),
  renameDialogHint: gettext("Provide the file store's new name."),
  namePlaceholder: gettext("Enter new file store name"),
  deleteDialogTitle: gettext("Delete File Store"),
  deleteDialogText: gettext("Are you sure you want to delete file store %(name)s?"),
  deleteWarning: gettext("All of its files are deleted. Smarter keeps a final copy for 30 days."),
  errorText: gettext("An error occurred while performing the operation on file store %(name)s."),
  cloneFailed: gettext("Failed to clone file store (%(status)s): %(error)s"),
  cloneSucceeded: gettext("Successfully cloned file store"),
  renameFailed: gettext("Failed to rename file store (%(status)s): %(error)s"),
  renameSucceeded: gettext("Successfully renamed file store"),
  deleteFailed: gettext("Failed to delete file store (%(status)s): %(error)s"),
  deleteSucceeded: gettext("Successfully deleted file store"),
});

export interface FileStoreToolbarProps {
  sessionContext: SessionContext;
  object: FileStore;
  onRequery: () => void;
}

export function FileStoreToolbar({ sessionContext, object, onRequery }: FileStoreToolbarProps) {
  return (
    <ResourceToolbar sessionContext={sessionContext} resource={object} messages={messages()} onRequery={onRequery} />
  );
}
