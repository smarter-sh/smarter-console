import { describe, expect, it } from "vitest";

import { statusInfo, usageText } from "./status";
import { leafTree } from "../../mocks/resourceTree";
import type { ResourceStatus } from "./types";

describe("statusInfo", () => {
  it("says something different of each status", () => {
    const statuses: ResourceStatus[] = [
      "planned",
      "modified",
      "applied",
      "leftover",
      "missing",
      "pending",
      "ready",
      "failed",
      "deleted",
    ];
    const infos = statuses.map(statusInfo);
    expect(new Set(infos.map(({ label }) => label)).size).toBe(statuses.length);
    expect(infos.every(({ title }) => title !== "")).toBe(true);
  });
});

describe("usageText", () => {
  it("says how full storage is, and nothing of anything else", () => {
    expect(usageText({ ...leafTree, usedBytes: 0, limitBytes: 1048576 })).toBe("0 bytes of 1 MB");
    expect(usageText(leafTree)).toBe("");
  });
});
