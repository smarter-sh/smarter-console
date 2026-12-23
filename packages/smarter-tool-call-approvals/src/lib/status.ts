/**
 * How the Approvals page names a request's status, and colors its badge.
 */
import { gettext } from "@smarter/common";

import type { ToolCallApprovalItem } from "../contract.gen";

export type ToolCallApprovalStatus = ToolCallApprovalItem["status"];

/**
 * The status, as people read it. A function, so that the label is translated when the page renders.
 *
 * @param status - The request's status.
 * @returns The label.
 */
export function statusLabel(status: ToolCallApprovalStatus): string {
  switch (status) {
    case "pending":
      return gettext("Waiting");
    case "approved":
      return gettext("Allowed");
    case "denied":
      return gettext("Denied");
    case "expired":
      return gettext("Expired");
    case "failed":
      return gettext("Failed");
  }
}

/**
 * The status badge's class: yellow while it waits, green once allowed, red once denied or failed, gray once expired.
 *
 * @param status - The request's status.
 * @returns The badge's Bootstrap class.
 */
export function statusBadgeClass(status: ToolCallApprovalStatus): string {
  switch (status) {
    case "pending":
      return "badge-light-warning";
    case "approved":
      return "badge-light-success";
    case "denied":
    case "failed":
      return "badge-light-danger";
    case "expired":
      return "badge-light";
  }
}
