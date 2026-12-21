/**
 * Toolbar React Component
 *
 * The toolbar of a Catalog, in each row of the ListView and in its DetailView: @smarter/common's ResourceToolbar,
 * with this list's messages. Edit opens the Catalog's manifest page, and Clone, Rename and Delete use the list api's
 * actions, with a dialog that asks, and one that reports the result.
 *
 * Props:
 * - sessionContext (SessionContext): Contains authentication and API information for backend operations.
 * - catalog (Catalog): The Catalog to manage.
 * - onRequery: Queries the list again, after an action succeeded.
 */
import type { SessionContext, ToolbarMessages } from "@smarter/common";
import { gettext, ResourceToolbar } from "@smarter/common";

import type { Catalog } from "../../lib/Types";

/** The toolbar's messages about Catalogs: whole sentences, so that they translate well. */
const messages = (): ToolbarMessages => ({
  editTitle: gettext("Edit: Open the YAML manifest that defines this Catalog"),
  cloneTitle: gettext("Clone: Clone this Catalog to a new Catalog owned by you"),
  renameTitle: gettext("Rename: Rename this Catalog"),
  deleteTitle: gettext("Delete: Delete this Catalog"),
  deleteForbiddenTitle: gettext(
    "Delete: You can't delete this Catalog, because another resource uses it, or you don't have permission to delete it",
  ),
  cloneDialogTitle: gettext("Clone Catalog"),
  cloneDialogText: gettext("Clone Catalog %(name)s to a new Catalog owned by you."),
  cloneDialogHint: gettext("Provide the new name for the cloned Catalog."),
  renameDialogTitle: gettext("Rename Catalog"),
  renameDialogText: gettext("Rename Catalog %(name)s."),
  renameDialogHint: gettext("Provide the new name for the Catalog."),
  namePlaceholder: gettext("Enter new Catalog name"),
  deleteDialogTitle: gettext("Delete Catalog"),
  deleteDialogText: gettext("Are you sure you want to delete Catalog %(name)s?"),
  errorText: gettext("An error occurred while performing the operation on Catalog %(name)s."),
  cloneFailed: gettext("Failed to clone Catalog (%(status)s): %(error)s"),
  cloneSucceeded: gettext("Successfully cloned Catalog"),
  renameFailed: gettext("Failed to rename Catalog (%(status)s): %(error)s"),
  renameSucceeded: gettext("Successfully renamed Catalog"),
  deleteFailed: gettext("Failed to delete Catalog (%(status)s): %(error)s"),
  deleteSucceeded: gettext("Successfully deleted Catalog"),
});

interface ToolbarProps {
  sessionContext: SessionContext;
  catalog: Catalog;
  onRequery: () => void;
}

export const Toolbar = ({ sessionContext, catalog, onRequery }: ToolbarProps) => (
  <ResourceToolbar sessionContext={sessionContext} resource={catalog} messages={messages()} onRequery={onRequery} />
);
