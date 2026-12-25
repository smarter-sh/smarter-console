/**
 * The toolbar of a database, in its row and in its detail: @smarter/common's ResourceToolbar, with whole sentences about
 * databases, so that they translate well.
 */
import { gettext, ResourceToolbar, type SessionContext, type ToolbarMessages } from "@smarter/common";

import type { Database } from "../lib/Types";

const messages = (): ToolbarMessages => ({
  editTitle: gettext("Edit: Open the YAML manifest that defines this database"),
  cloneTitle: gettext("Clone: Make a new, empty database with the same limit and lifecycle"),
  renameTitle: gettext("Rename: Rename this database"),
  deleteTitle: gettext("Delete: Delete this database and its data"),
  deleteForbiddenTitle: gettext(
    "Delete: You can't delete this database, because SqlPlugins use it, or you don't have permission to delete it",
  ),
  cloneDialogTitle: gettext("Clone Database"),
  cloneDialogText: gettext("Make a new, empty database with the limit and the lifecycle of %(name)s."),
  cloneDialogHint: gettext("Provide the new database's name."),
  renameDialogTitle: gettext("Rename Database"),
  renameDialogText: gettext("Rename database %(name)s. Its data stays where it is."),
  renameDialogHint: gettext("Provide the database's new name."),
  namePlaceholder: gettext("Enter new database name"),
  deleteDialogTitle: gettext("Delete Database"),
  deleteDialogText: gettext("Are you sure you want to delete database %(name)s?"),
  deleteWarning: gettext("All of its data is deleted. Smarter keeps a final backup for 30 days."),
  errorText: gettext("An error occurred while performing the operation on database %(name)s."),
  cloneFailed: gettext("Failed to clone database (%(status)s): %(error)s"),
  cloneSucceeded: gettext("Successfully cloned database"),
  renameFailed: gettext("Failed to rename database (%(status)s): %(error)s"),
  renameSucceeded: gettext("Successfully renamed database"),
  deleteFailed: gettext("Failed to delete database (%(status)s): %(error)s"),
  deleteSucceeded: gettext("Successfully deleted database"),
});

export interface DatabaseToolbarProps {
  sessionContext: SessionContext;
  object: Database;
  onRequery: () => void;
}

export function DatabaseToolbar({ sessionContext, object, onRequery }: DatabaseToolbarProps) {
  return (
    <ResourceToolbar sessionContext={sessionContext} resource={object} messages={messages()} onRequery={onRequery} />
  );
}
