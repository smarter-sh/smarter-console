/** The region that the user's browser is set to, and its currency. */
import { describe, expect, it } from "vitest";

import { browserCountry, countryCurrency } from "@/lib/regions";

describe("browserCountry", () => {
  it.each([
    ["en-CA", "CA"],
    ["fr", "FR"],
    ["en", "US"],
    ["pt-BR", "BR"],
    ["not a language", undefined],
  ])("is, for %s, %s", (language, country) => {
    expect(browserCountry(language)).toBe(country);
  });

  it("reads the browser's own language", () => {
    expect(browserCountry()).toBe("US");
  });
});

describe("countryCurrency", () => {
  it.each([
    ["CA", "CAD"],
    ["FR", "EUR"],
    ["MX", "MXN"],
    ["US", "USD"],
    ["AQ", undefined],
  ])("is, for %s, %s", (country, currency) => {
    expect(countryCurrency(country)).toBe(currency);
  });
});
