import { describe, expect, it } from "vitest";

import { METRICS } from "./format";

describe("Reports format", () => {
  it("offers every metric of a Provider's usage", () => {
    expect(METRICS.map((metric) => `${metric.value}: ${metric.label}`)).toEqual([
      "cost: Cost",
      "totalTokens: Tokens",
      "requests: Calls",
    ]);
  });
});
