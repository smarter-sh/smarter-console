/** The language that the user's browser prefers, among the console's. */
import { describe, expect, it } from "vitest";

import { browserLanguage } from "@/lib/language";

const languages = ["en", "es", "fr", "pt-br"].map((code) => ({ code, name: code }));

describe("browserLanguage", () => {
  it.each([
    [["fr"], "fr"],
    [["pt-BR", "en"], "pt-br"],
    [["pt-PT"], "pt-br"],
    [["es-MX", "en-US"], "es"],
    [["de-DE", "fr-CA"], "fr"],
    [["de"], "en"],
    [[], "en"],
  ])("is, for a browser in %s, %s", (preferred, expected) => {
    expect(browserLanguage(languages, preferred)).toBe(expected);
  });

  it("reads the browser's own languages", () => {
    expect(browserLanguage(languages)).toBe("en");
  });
});
