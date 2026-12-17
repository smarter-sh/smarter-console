import { describe, expect, it } from "vitest";

import { parseAnnotations, parseNetworks, parseTags } from "./CreateKey";

describe("parseTags", () => {
  it("splits on commas, and drops blanks and repeats", () => {
    expect(parseTags(" team-data, notebook,, team-data ,")).toEqual(["team-data", "notebook"]);
    expect(parseTags("")).toEqual([]);
  });
});

describe("parseAnnotations", () => {
  it("reads one key=value per line, and keeps an = in a value", () => {
    expect(parseAnnotations("acme.com/team = data\n\nacme.com/query=a=b")).toEqual({
      annotations: { "acme.com/team": "data", "acme.com/query": "a=b" },
      invalid: [],
    });
  });

  it("reports the lines that aren't key=value", () => {
    expect(parseAnnotations("no equals\n=value\nok=1")).toEqual({
      annotations: { ok: "1" },
      invalid: ["no equals", "=value"],
    });
  });
});

describe("parseNetworks", () => {
  it("splits on commas, spaces and lines, and drops blanks and repeats", () => {
    expect(parseNetworks(" 203.0.113.0/24,2001:db8::/32\n\n10.8.0.0/16 203.0.113.0/24, ")).toEqual([
      "203.0.113.0/24",
      "2001:db8::/32",
      "10.8.0.0/16",
    ]);
    expect(parseNetworks("")).toEqual([]);
  });
});
