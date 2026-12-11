import { describe, expect, it } from "vitest";

import { formatErrorRate, METRICS } from "./format";

describe("Usage format", () => {
  it("formats the error rate", () => {
    expect(formatErrorRate({ requests: 40, errors: 1 })).toBe("2.5%");
    expect(formatErrorRate({ requests: 0, errors: 0 })).toBe("–");
  });

  it("offers every metric of a Proxy's usage", () => {
    expect(METRICS.map((metric) => metric.value)).toEqual(["cost", "totalTokens", "requests", "errors"]);
  });
});
