/** The bar at the bottom: the folder that the app is in, how far the app is, in a line, and when the person last worked on it. */
import { formatFromNow, gettext, interpolate, ngettext } from "@smarter/common";

import type { AppFolder, AppProjectDetail } from "../contract.gen";

/** The folder's git repository, as VS Code shows it: the branch, and what isn't committed, pushed or pulled. */
function folderItems(folder: AppFolder) {
  if (!folder.isConnected) {
    return [{ key: "folder", icon: "bi-plug", text: gettext("No folder connected") }];
  }
  const parts = [folder.branch];
  if (folder.changes.length > 0) {
    const text = ngettext("%(count)s file to commit", "%(count)s files to commit", folder.changes.length);
    parts.push(interpolate(text, { count: folder.changes.length }));
  }
  if (folder.ahead > 0) parts.push(interpolate(gettext("%(count)s to push"), { count: folder.ahead }));
  if (folder.behind > 0) parts.push(interpolate(gettext("%(count)s to pull"), { count: folder.behind }));
  const items = [{ key: "folder", icon: "bi-git", text: parts.filter(Boolean).join(", ") }];
  if (folder.conflicts.length > 0) {
    const text = ngettext(
      "%(count)s file changed both here and in your folder: ask App Builder",
      "%(count)s files changed both here and in your folder: ask App Builder",
      folder.conflicts.length,
    );
    items.push({
      key: "conflicts",
      icon: "bi-exclamation-triangle",
      text: interpolate(text, { count: folder.conflicts.length }),
    });
  }
  return items;
}

export function StatusBar({ detail: { project, folder, manifests, records } }: { detail: AppProjectDetail }) {
  const settled = records.filter((record) => record.kind !== "note");
  const present = manifests.filter(({ state }) => state !== "deleted");
  const applied = present.filter(({ state }) => state === "applied").length;
  const failed = manifests.filter(({ error }) => error).length;
  const items = [
    { key: "app", icon: "bi-box", text: project.name },
    ...folderItems(folder),
    {
      key: "failed",
      icon: "bi-x-circle",
      text: interpolate(gettext("%(count)s failed"), { count: String(failed) }),
    },
    {
      key: "applied",
      icon: "bi-cloud-check",
      text: interpolate(gettext("%(applied)s of %(total)s applied"), {
        applied: String(applied),
        total: String(present.length),
      }),
    },
    {
      key: "records",
      icon: "bi-list-check",
      text: interpolate(gettext("%(count)s requirements and decisions"), { count: String(settled.length) }),
    },
  ];
  return (
    <footer className="smarter-app-builder-status">
      {items.map(({ key, icon, text }) => (
        <span key={key}>
          <i className={`bi ${icon}`} aria-hidden="true" /> {text}
        </span>
      ))}
      <span className="ms-auto">
        <i className="bi bi-clock" aria-hidden="true" />{" "}
        {interpolate(gettext("Last worked on %(when)s"), { when: formatFromNow(project.workedOnAt) })}
      </span>
    </footer>
  );
}
