/**
 * The contract between a Proxy's Reports and History tabs and the Smarter backend: contract/proxy-usage.schema.json, which the
 * backend generates from its Pydantic models (smarter.apps.backoffice.proxy.api.web.reports.usage_contract).
 *
 * - src/contract.gen.ts, the TypeScript types, must be generated from the current schema.
 * - The test fixtures, which the stories and tests use as the api's responses, must match it, so that
 *   the tests can't pass against responses that the backend never sends.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

import { makeHistoryPage, makeUsageReport, ownUsageReport } from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "proxy-usage.schema.json"), "utf-8"));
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
    expect(errors("ProxyUsageReport", makeUsageReport())).toEqual([]);
    expect(errors("ProxyUsageReport", ownUsageReport)).toEqual([]);
    expect(errors("ProxyUsageReport", makeUsageReport({ granularity: "month", user: 7, apiKey: "none" }))).toEqual([]);
    const [account] = makeUsageReport().accounts;
    expect(errors("ProxyUsageReport", makeUsageReport({ accounts: [{ ...account, accountId: null }] }))).toEqual([]);
  });

  it("history pages", () => {
    expect(errors("ProxyHistoryPage", makeHistoryPage(0, 3, "page-2"))).toEqual([]);
    expect(errors("ProxyHistoryPage", makeHistoryPage(3, 2, null))).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("ProxyUsageReport", makeUsageReport({ granularity: "hour" as never }))).not.toEqual([]);
    expect(errors("ProxyUsageReport", makeUsageReport({ scope: "everyone" as never }))).not.toEqual([]);
    const { totals: _totals, ...withoutTotals } = makeUsageReport();
    expect(errors("ProxyUsageReport", withoutTotals)).not.toEqual([]);
    expect(errors("ProxyUsageReport", { ...makeUsageReport(), paths: [] })).not.toEqual([]);
    const [entry] = makeHistoryPage(0, 1, null).entries;
    expect(errors("ProxyHistoryEntry", { ...entry, id: 1000 })).not.toEqual([]);
  });
});
