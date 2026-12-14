/** Reading CSV files and spreadsheets' cells. */
import { describe, expect, it } from "vitest";

import { columnField, parseCells, readCsvFile } from "@/lib/spreadsheet";

describe("parseCells", () => {
  it("reads quoted cells, with separators, line breaks and quotes in them", () => {
    expect(parseCells('a,"b, c","say ""hi"""\r\n\r\n"two\nlines", d ,\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["two\nlines", "d", ""],
    ]);
  });

  it("reads a spreadsheet's cells, and a semicolon-separated file", () => {
    expect(parseCells("a\tb, c\nd\te")).toEqual([
      ["a", "b, c"],
      ["d", "e"],
    ]);
    expect(parseCells("a;b\nc;d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
    expect(parseCells("a, b\nc", "\t")).toEqual([["a, b"], ["c"]]);
  });
});

describe("columnField", () => {
  it("finds a column by its name, whatever its case and punctuation, but not with a number", () => {
    const names = { companyName: ["company", "companyname"] };
    expect(columnField("Company_Name", names)).toBe("companyName");
    expect(columnField("Company 1", names)).toBeNull();
  });
});

describe("readCsvFile", () => {
  it("reads UTF-8, without its byte order mark, and Windows-1252", async () => {
    const utf8 = new File([new Uint8Array([0xef, 0xbb, 0xbf, 0x4a, 0xc3, 0xa9])], "utf8.csv");
    expect(await readCsvFile(utf8)).toBe("Jé");
    const windows = new File([new Uint8Array([0x4a, 0xe9])], "windows.csv");
    expect(await readCsvFile(windows)).toBe("Jé");
  });
});
