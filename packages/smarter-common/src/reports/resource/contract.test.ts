/**
 * The contract between the resource usage reports and the Smarter backend: contract/resource-usage.schema.json, which
 * the backend generates from its Pydantic models (smarter.lib.reports.engine.contract).
 *
 * - ./contract.gen.ts, the TypeScript types, must be generated from the current schema.
 * - The example data (../../mocks/resourceReports), which the stories and tests of every package that shows these
 *   reports use as the api's responses, must match it, so that the tests can't pass against responses that the
 *   backend never sends.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

import {
  KIND_BREAKDOWNS,
  makeHistoryPage,
  makeOwnResourceUsageReport,
  makeResourceSummary,
  makeResourceUsageReport,
} from "../../mocks/resourceReports";
import type { ResourceReportKind } from "./api";

const root = path.resolve(import.meta.dirname, "..", "..", "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "resource-usage.schema.json"), "utf-8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
ajv.addSchema(schema);

/** The errors of data against a definition of the schema: none if it matches. */
function errors(definition: string, data: unknown): string[] {
  const validate = ajv.getSchema(`${schema.$id}#/$defs/${definition}`);
  if (!validate) throw new Error(`The schema has no definition ${definition}`);
  return validate(data)
    ? []
    : (validate.errors ?? []).map((error) => `${definition}${error.instancePath} ${error.message}`);
}

const KINDS = Object.keys(KIND_BREAKDOWNS) as ResourceReportKind[];

describe("the contract's TypeScript types", () => {
  it("are generated from the current schema", () => {
    expect(() =>
      execFileSync(process.execPath, [path.join(root, "scripts", "resource-usage-types.mjs"), "--check"], {
        stdio: "pipe",
      }),
    ).not.toThrow();
  });
});

describe("the example data match the contract", () => {
  it.each(KINDS)("a %s's reports", (kind) => {
    expect(errors("ResourceUsageReport", makeResourceUsageReport(kind))).toEqual([]);
    expect(errors("ResourceUsageReport", makeOwnResourceUsageReport(kind))).toEqual([]);
    expect(errors("ResourceHistoryPage", makeHistoryPage(kind, 5, 0, "cursor"))).toEqual([]);
    expect(errors("ResourceUsageSummary", makeResourceSummary(kind))).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("ResourceUsageReport", makeResourceUsageReport("llmclient", { kind: "proxy" as never }))).not.toEqual(
      [],
    );
    expect(
      errors("ResourceUsageReport", makeResourceUsageReport("llmclient", { breakdowns: ["paths" as never] })),
    ).not.toEqual([]);
    expect(errors("ResourceUsageReport", { ...makeResourceUsageReport(), extra: true })).not.toEqual([]);
    expect(
      errors("ResourceHistoryPage", makeHistoryPage("llmclient", 1, 0, null, { nextCursor: 3 as never })),
    ).not.toEqual([]);
  });
});
