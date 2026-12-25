import { describe, expect, it } from "vitest";

import { formatBytes } from "./formatBytes";

describe("formatBytes", () => {
  it.each([
    [0, "0 bytes"],
    [1536, "1.5 kB"],
    [100 * 1024 * 1024, "100 MB"],
    [5 * 1024 ** 4, "5,120 GB"],
  ])("shows %d in the largest unit that fits", (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});
