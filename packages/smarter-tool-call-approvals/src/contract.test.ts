/**
 * The contract between the Approvals page and the Smarter backend: contract/tool-call-approvals.schema.json, which
 * the backend generates from its Pydantic models (smarter.apps.backoffice.llmtool.approvals.contract).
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

import { allowedApproval, expiredApproval, makeApproval, makePage } from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "tool-call-approvals.schema.json"), "utf-8"));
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
  it("the list", () => {
    expect(errors("ToolCallApprovalPage", makePage())).toEqual([]);
    expect(errors("ToolCallApprovalPage", makePage([]))).toEqual([]);
  });

  it("each request", () => {
    for (const approval of [makeApproval(), allowedApproval, expiredApproval]) {
      expect(errors("ToolCallApprovalItem", approval)).toEqual([]);
    }
  });

  it("a decision and its answer", () => {
    expect(errors("ToolCallApprovalDecisionRequest", { decision: "approve", reason: "" })).toEqual([]);
    expect(errors("ToolCallApprovalDecisionResponse", { approval: makeApproval() })).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("ToolCallApprovalItem", makeApproval({ status: "allowed" as never }))).not.toEqual([]);
    expect(errors("ToolCallApprovalItem", { ...makeApproval(), extra: 1 })).not.toEqual([]);
    expect(errors("ToolCallApprovalDecisionRequest", { decision: "maybe", reason: "" })).not.toEqual([]);
    expect(errors("ToolCallApprovalDecisionRequest", { decision: "deny", reason: "x".repeat(1001) })).not.toEqual([]);
  });
});
