/**
 * The contract between the diagrams of a resource and the Smarter backend: contract/resource-diagrams.schema.json,
 * which the backend generates from its Pydantic models (smarter.apps.backoffice.dashboard.diagrams.contract).
 *
 * - ./contract.gen.ts, the TypeScript types, must be generated from the current schema.
 * - The example data (../../mocks/diagrams) must match it, so that the tests can't pass against data that the backend
 *   never sends.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

import {
  blockedResult,
  budgetChecks,
  changeReach,
  ownerBudgetChecks,
  promptPath,
  proxyPath,
  redactedResult,
  stoppedBudgetChecks,
  uncheckedPath,
} from "../../mocks/diagrams";

const root = path.resolve(import.meta.dirname, "..", "..", "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "resource-diagrams.schema.json"), "utf-8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
ajv.addFormat("date-time", (value: string) => !Number.isNaN(Date.parse(value)));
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
      execFileSync(process.execPath, [path.join(root, "scripts", "resource-diagrams-types.mjs"), "--check"], {
        stdio: "pipe",
      }),
    ).not.toThrow();
  });
});

describe("the example data match the contract", () => {
  it.each([
    ["PromptPath", promptPath],
    ["PromptPath", proxyPath],
    ["PromptPath", uncheckedPath],
    ["TryResult", blockedResult],
    ["TryResult", redactedResult],
    ["TriedText", { stage: "input", text: "hello" }],
    ["BudgetChecks", budgetChecks],
    ["BudgetChecks", ownerBudgetChecks],
    ["BudgetChecks", stoppedBudgetChecks],
    ["ChangeReach", changeReach],
  ])("a %s", (definition, data) => {
    expect(errors(definition, data)).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("PromptPath", { ...promptPath, extra: true })).not.toEqual([]);
    expect(errors("TryResult", { ...blockedResult, stage: "model" })).not.toEqual([]);
  });
});
