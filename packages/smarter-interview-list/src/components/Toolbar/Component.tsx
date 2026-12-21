/**
 * Toolbar React Component
 *
 * The toolbar of an Interview, in each row of the ListView and in its DetailView: @smarter/common's ResourceToolbar,
 * with this list's messages. Edit opens the Interview's manifest page, and Clone, Rename and Delete use the list api's
 * actions, with a dialog that asks, and one that reports the result.
 *
 * Props:
 * - sessionContext (SessionContext): Contains authentication and API information for backend operations.
 * - interview (Interview): The Interview to manage.
 * - onRequery: Queries the list again, after an action succeeded.
 */
import type { SessionContext, ToolbarMessages } from "@smarter/common";
import { gettext, ResourceToolbar } from "@smarter/common";

import type { Interview } from "../../lib/Types";

/** The toolbar's messages about Interviews: whole sentences, so that they translate well. */
const messages = (): ToolbarMessages => ({
  editTitle: gettext("Edit: Open the YAML manifest that defines this Interview"),
  cloneTitle: gettext("Clone: Clone this Interview to a new Interview owned by you"),
  renameTitle: gettext("Rename: Rename this Interview"),
  deleteTitle: gettext("Delete: Delete this Interview"),
  deleteForbiddenTitle: gettext(
    "Delete: You can't delete this Interview, because an LLMClient uses it, or you don't have permission to delete it",
  ),
  cloneDialogTitle: gettext("Clone Interview"),
  cloneDialogText: gettext("Clone Interview %(name)s to a new Interview owned by you."),
  cloneDialogHint: gettext("Provide the new name for the cloned Interview."),
  renameDialogTitle: gettext("Rename Interview"),
  renameDialogText: gettext("Rename Interview %(name)s."),
  renameDialogHint: gettext("Provide the new name for the Interview."),
  namePlaceholder: gettext("Enter new Interview name"),
  deleteDialogTitle: gettext("Delete Interview"),
  deleteDialogText: gettext("Are you sure you want to delete Interview %(name)s?"),
  deleteWarning: gettext("Its runs, and every answer that people gave in them, are deleted with it."),
  errorText: gettext("An error occurred while performing the operation on Interview %(name)s."),
  cloneFailed: gettext("Failed to clone Interview (%(status)s): %(error)s"),
  cloneSucceeded: gettext("Successfully cloned Interview"),
  renameFailed: gettext("Failed to rename Interview (%(status)s): %(error)s"),
  renameSucceeded: gettext("Successfully renamed Interview"),
  deleteFailed: gettext("Failed to delete Interview (%(status)s): %(error)s"),
  deleteSucceeded: gettext("Successfully deleted Interview"),
});

interface ToolbarProps {
  sessionContext: SessionContext;
  interview: Interview;
  onRequery: () => void;
}

export const Toolbar = ({ sessionContext, interview, onRequery }: ToolbarProps) => (
  <ResourceToolbar sessionContext={sessionContext} resource={interview} messages={messages()} onRequery={onRequery} />
);
