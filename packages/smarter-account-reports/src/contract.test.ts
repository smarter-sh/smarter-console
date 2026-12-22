/**
 * The contract between the account reports and the Smarter backend: contract/account-reports.schema.json,
 * which the backend generates from its Pydantic models (smarter.apps.core.account.api.web.reports.contract).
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
  accountChoices,
  makeAccountSummary,
  makeBudgetHistory,
  makeClassProgress,
  makeCommandLatency,
  makeCredentials,
  makeErrors,
  makeFailedRequests,
  makeLatency,
  makeStudentProgress,
  makeUserDetail,
  makeUsersReport,
  ownAccountSummary,
  ownClassProgress,
  ownUsersReport,
} from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "account-reports.schema.json"), "utf-8"));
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
  it("user lists", () => {
    expect(errors("AccountUsersReport", makeUsersReport())).toEqual([]);
    expect(errors("AccountUsersReport", ownUsersReport)).toEqual([]);
    expect(errors("AccountChoices", accountChoices)).toEqual([]);
  });

  it("user details", () => {
    expect(errors("UserDetailReport", makeUserDetail())).toEqual([]);
  });

  it("account summaries", () => {
    expect(errors("AccountSummaryReport", makeAccountSummary())).toEqual([]);
    expect(errors("AccountSummaryReport", ownAccountSummary)).toEqual([]);
  });

  it("class and student progress", () => {
    expect(errors("ClassProgressReport", makeClassProgress())).toEqual([]);
    expect(errors("ClassProgressReport", ownClassProgress)).toEqual([]);
    expect(errors("StudentProgressReport", makeStudentProgress())).toEqual([]);
  });

  it("budget histories and credentials", () => {
    expect(errors("BudgetHistoryReport", makeBudgetHistory())).toEqual([]);
    expect(errors("CredentialsReport", makeCredentials())).toEqual([]);
  });

  it("latency", () => {
    expect(errors("LatencyReport", makeLatency())).toEqual([]);
    expect(errors("LatencyReport", makeCommandLatency())).toEqual([]);
  });

  it("errors", () => {
    expect(errors("ErrorsReport", makeErrors())).toEqual([]);
    const page = { scope: "all", requests: makeFailedRequests(), nextCursor: null };
    expect(errors("FailedRequestsPage", page)).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("AccountUsersReport", makeUsersReport({ scope: "everyone" as never }))).not.toEqual([]);
    expect(errors("AccountUsersReport", { ...makeUsersReport(), activeUsers: 2 })).not.toEqual([]);
    expect(errors("UserDetailReport", { ...makeUserDetail(), lastLogin: undefined })).not.toEqual([]);
  });
});
