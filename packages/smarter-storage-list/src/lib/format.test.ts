import { describe, expect, it } from "vitest";

import { formatBytes, formatDay, lifecycleText } from "@/lib/format";
import { makeFileStore } from "@/mocks/fixtures";

describe("format", () => {
  it("writes sizes in the largest unit that fits", () => {
    expect(formatBytes(0)).toBe("0 bytes");
    expect(formatBytes(1536)).toBe("1.5 kB");
    expect(formatBytes(500 * 1024 * 1024)).toBe("500 MB");
    expect(formatBytes(5000 * 1024 ** 3)).toBe("5,000 GB");
  });

  it("writes a day as that day, in any time zone", () => {
    expect(formatDay("2027-06-30")).toBe("Jun 30, 2027");
  });

  it("says when the data is deleted", () => {
    expect(lifecycleText(makeFileStore(1))).toBe("After 180 days without use");
    expect(lifecycleText(makeFileStore(1, { lifecycle: "date", unusedDays: null }))).toBe("On a date");
    expect(lifecycleText(makeFileStore(1, { lifecycle: "forever", unusedDays: null }))).toBe("Never");
  });
});
