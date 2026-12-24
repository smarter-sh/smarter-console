import { describe, expect, it } from "vitest";

import { appOfLink } from "./apps";

describe("appOfLink", () => {
  it("knows the links to apps from every other link", () => {
    expect(appOfLink("/app-builder/rMTAwx/")).toBe("rMTAwx");
    expect(appOfLink("/app-builder/rMTAwx")).toBe("rMTAwx");
    expect(appOfLink("/app-builder/")).toBe("");
    expect(appOfLink("/workbench/rMTAwx/")).toBe("");
    expect(appOfLink("https://example.com/app-builder/rMTAwx/")).toBe("");
  });
});
