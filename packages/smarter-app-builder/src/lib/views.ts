/** The views of the side bar: see components/SideBar.tsx. */
import { gettext } from "@smarter/common";

export type View = "explorer" | "records" | "secrets";

/** The name of a view. */
export function viewLabel(view: View): string {
  if (view === "records") return gettext("Requirements and decisions");
  if (view === "secrets") return gettext("Passwords and keys");
  // Translators: the view of the app's files, as VS Code calls it.
  return gettext("Explorer");
}
