import { describe, expect, it } from "vitest";

import { parseAnnotations, parseTags } from "./CreateKey";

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
