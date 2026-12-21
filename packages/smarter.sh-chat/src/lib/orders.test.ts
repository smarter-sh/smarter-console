import { describe, expect, it } from "vitest";

import { formatAmount } from "./orders";

describe("formatAmount", () => {
  it("writes a decimal string from the platform as an amount of its currency", () => {
    expect(formatAmount("37.50", "CAD")).toBe(
      new Intl.NumberFormat(undefined, { style: "currency", currency: "CAD" }).format(37.5),
    );
  });

  it("writes an amount that isn't a number as it came, with its currency", () => {
    expect(formatAmount("lots", "CAD")).toBe("lots CAD");
  });

  it("writes an amount in a currency that the browser doesn't know with the code", () => {
    expect(formatAmount("2", "ZZZZ")).toBe("2.00 ZZZZ");
  });
});
