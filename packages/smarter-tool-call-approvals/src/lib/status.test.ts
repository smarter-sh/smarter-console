import { describe, expect, it } from "vitest";

import { statusBadgeClass, statusLabel, type ToolCallApprovalStatus } from "./status";

const STATUSES: ToolCallApprovalStatus[] = ["pending", "approved", "denied", "expired", "failed"];

describe("a request's status", () => {
  it("has a label for every status", () => {
    const labels = STATUSES.map(statusLabel);
    expect(labels).toEqual(["Waiting", "Allowed", "Denied", "Expired", "Failed"]);
  });

  it("colors its badge by how the request ended", () => {
    const classes = STATUSES.map(statusBadgeClass);
    expect(classes).toEqual([
      "badge-light-warning",
      "badge-light-success",
      "badge-light-danger",
      "badge-light",
      "badge-light-danger",
    ]);
  });
});
