/**
 * The contract between this package and the Smarter backend: contract/app-storage.schema.json, which the backend
 * generates from its Pydantic models (smarter.apps.backoffice.storage.contract).
 *
 * - src/contract.gen.ts, the TypeScript types, must be generated from the current schema.
 * - The fixtures, which the tests use as the api's answers, must match it.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

import { login, scripts } from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "app-storage.schema.json"), "utf-8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
ajv.addSchema(schema, "contract");

/** Whether data matches a definition of the schema. */
function matches(definition: string, data: unknown): boolean {
  const validate = ajv.getSchema(`contract#/$defs/${definition}`);
  if (!validate) throw new Error(`The schema has no definition ${definition}`);
  return validate(data) as boolean;
}

describe("the contract", () => {
  it("has current TypeScript types", () => {
    const script = path.join(root, "scripts", "contract-types.mjs");
    expect(() => execFileSync(process.execPath, [script, "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("matches the fixtures", () => {
    expect(matches("DatabaseLogin", login)).toBe(true);
    expect(matches("DatabaseScripts", { scripts })).toBe(true);
    expect(matches("DatabaseScriptApproval", { sql: scripts[1].sql })).toBe(true);
  });

  it("rejects what the backend never sends", () => {
    expect(matches("DatabaseLogin", { ...login, port: "3306" })).toBe(false);
    expect(matches("DatabaseScripts", { scripts: [{ ...scripts[0], status: "lost" }] })).toBe(false);
  });
});
