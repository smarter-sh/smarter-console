/**
 * The contract between App Builder's pages and the Smarter backend: contract/app-builder.schema.json, which
 * the backend generates from its Pydantic models (smarter.apps.frontoffice.appbuilder.api.web.contract).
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

import {
  connectedFolder,
  detail,
  gitResult,
  newDetail,
  newProjectRow,
  noDeboard,
  projectRow,
  readyDeboard,
} from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "app-builder.schema.json"), "utf-8"));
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
  it("the list, and a project's page", () => {
    expect(errors("AppProjectPage", { objects: [newProjectRow, projectRow] })).toEqual([]);
    expect(errors("AppProjectDetail", detail)).toEqual([]);
    expect(errors("AppProjectDetail", newDetail)).toEqual([]);
    expect(errors("AppProjectDetail", { ...detail, folder: connectedFolder })).toEqual([]);
    expect(errors("AppGitResult", gitResult)).toEqual([]);
    expect(errors("AppDeboard", noDeboard)).toEqual([]);
    expect(errors("AppDeboard", readyDeboard)).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("AppProjectDetail", { ...detail, extra: 1 })).not.toEqual([]);
    expect(errors("AppProjectNameRequest", { name: "x".repeat(101) })).not.toEqual([]);
  });
});
