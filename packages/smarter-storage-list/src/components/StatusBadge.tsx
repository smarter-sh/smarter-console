/** Whether a Database or a FileStore can be used, in a word. */
import { gettext } from "@smarter/common";

import type { StoredData } from "../lib/Types";

/** The word, and the badge's color. */
function look({ status, isFull }: StoredData): [string, string] {
  if (status === "pending") return [gettext("Being created"), "badge-light-warning"];
  if (status === "failed") return [gettext("Failed"), "badge-light-danger"];
  if (status === "deleted") return [gettext("Data deleted"), "badge-light"];
  if (isFull) return [gettext("Full"), "badge-light-danger"];
  return [gettext("Ready"), "badge-light-success"];
}

export function StatusBadge({ stored }: { stored: StoredData }) {
  const [label, color] = look(stored);
  return (
    <span className={`badge ${color} fw-semibold`} title={stored.statusReason || undefined}>
      {label}
    </span>
  );
}
