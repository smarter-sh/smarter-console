/** How a card shows what the platform has of its resource. */
import { formatBytes } from "../../lib/formatBytes";
import { gettext, interpolate } from "../../lib/i18n";

import type { Tone } from "./kinds";
import type { ResourceStatus, ResourceTreeNode } from "./types";

export interface StatusInfo {
  tone: Tone;
  /** The status, in a word or two. */
  label: string;
  /** What it means. */
  title: string;
}

/** The presentation of a status. */
export function statusInfo(status: ResourceStatus): StatusInfo {
  switch (status) {
    case "planned":
      return { tone: "secondary", label: gettext("Planned"), title: gettext("It isn't on the platform yet") };
    case "modified":
      return {
        tone: "warning",
        label: gettext("Changed"),
        title: gettext("Its manifest changed since it was applied"),
      };
    case "applied":
      return { tone: "success", label: gettext("Applied"), title: gettext("The platform has it as its manifest says") };
    case "leftover":
      return {
        tone: "warning",
        label: gettext("Left over"),
        title: gettext("Its manifest was deleted, and it is still on the platform"),
      };
    case "missing":
      return { tone: "danger", label: gettext("Not found"), title: gettext("The platform has no such resource") };
    case "pending":
      return { tone: "info", label: gettext("In progress"), title: gettext("Smarter is making it") };
    case "ready":
      return { tone: "success", label: gettext("Ready"), title: gettext("It is in use") };
    case "failed":
      return { tone: "danger", label: gettext("Failed"), title: gettext("Smarter couldn't make it") };
    case "deleted":
      return { tone: "secondary", label: gettext("Deleted"), title: gettext("Its data was deleted") };
  }
}

/** How full a node's storage is, e.g. "1.5 MB of 100 MB", or empty for a node that isn't storage. */
export function usageText({ usedBytes, limitBytes }: ResourceTreeNode): string {
  if (usedBytes == null || limitBytes == null) return "";
  const parts = { used: formatBytes(usedBytes), limit: formatBytes(limitBytes) };
  return interpolate(gettext("%(used)s of %(limit)s"), parts);
}
