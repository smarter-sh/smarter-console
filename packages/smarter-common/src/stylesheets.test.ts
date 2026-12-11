/**
 * A stylesheet is imported by the module that uses its classes, never by an index that only re-exports.
 *
 * package.json's sideEffects says that only stylesheets have side effects, so a production build skips an index
 * whose exports come from other modules, and a stylesheet that only the index imported is left out of the console's
 * build: the reports tab shipped without its styles that way. The dev server and Storybook don't skip it, so only
 * a production build shows the difference.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = import.meta.dirname;
const STYLESHEET_IMPORT = /^\s*import\s+["'][^"']+\.css["'];?\s*$/m;

/** The index.ts and index.tsx files under a folder. */
function indexFiles(folder: string): string[] {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(folder, entry.name);
    if (entry.isDirectory()) return indexFiles(entryPath);
    return /^index\.tsx?$/.test(entry.name) ? [entryPath] : [];
  });
}

describe("stylesheets", () => {
  it("finds the package's indexes", () => {
    expect(indexFiles(SRC)).toContain(path.join(SRC, "reports", "index.tsx"));
  });

  it.each(indexFiles(SRC).map((file) => [path.relative(SRC, file)]))("%s imports no stylesheet", (file: string) => {
    expect(fs.readFileSync(path.join(SRC, file), "utf8")).not.toMatch(STYLESHEET_IMPORT);
  });

  it.each([["reports/UsageReports.tsx"], ["reports/tables.tsx"], ["reports/charts.tsx"], ["reports/reports.ts"]])(
    "%s imports the reports' stylesheet",
    (file: string) => {
      expect(fs.readFileSync(path.join(SRC, file), "utf8")).toMatch(/^import "\.\/styles\.css";$/m);
    },
  );
});
