/**
 * The contract between the CLI Activity page and the Smarter backend: contract/cli-usage.schema.json, which the
 * backend generates from its Pydantic models (smarter.apps.backoffice.api.web.cli.reports.contract).
 *
 * - src/contract.gen.ts, the TypeScript types, must be generated from the current schema.
 * - The test fixtures, which the stories and tests use as the api's responses, must match it, so that the tests can't
 *   pass against responses that the backend never sends.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

import { makeHistoryPage, makeSuperuserReport, makeUsageReport, ownUsageReport } from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "cli-usage.schema.json"), "utf-8"));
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

describe("the contract's TypeScript types", () => {
  it("are generated from the current schema", () => {
    expect(() =>
      execFileSync(process.execPath, [path.join(root, "scripts", "contract-types.mjs"), "--check"], { stdio: "pipe" }),
    ).not.toThrow();
  });
});

describe("the test fixtures match the contract", () => {
  it("reports", () => {
    expect(errors("CliUsageReport", makeUsageReport())).toEqual([]);
    expect(errors("CliUsageReport", makeSuperuserReport())).toEqual([]);
    expect(errors("CliUsageReport", ownUsageReport)).toEqual([]);
  });

  it("history pages", () => {
    expect(errors("CliHistoryPage", makeHistoryPage(5, 0, "page-2"))).toEqual([]);
    expect(errors("CliHistoryPage", makeHistoryPage(3, 5))).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("CliUsageReport", makeUsageReport({ granularity: "hour" as never }))).not.toEqual([]);
    expect(errors("CliUsageReport", { ...makeUsageReport(), models: [] })).not.toEqual([]);
    const [entry] = makeHistoryPage(1).entries;
    expect(errors("CliHistoryEntry", { ...entry, status: "200" })).not.toEqual([]);
  });
});
