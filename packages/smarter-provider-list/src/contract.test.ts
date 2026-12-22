/**
 * The contract between a Provider's Reports tab, the Model costs reports and the Smarter backend: contract/provider-usage.schema.json, which
 * the backend generates from its Pydantic models (smarter.apps.backoffice.provider.api.web.reports.usage_contract).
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

import {
  makeBilling,
  makeModelCostDetail,
  makeModelCosts,
  makeUsageReport,
  ownUsageReport,
  superuserUsageReport,
} from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "provider-usage.schema.json"), "utf-8"));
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
    expect(errors("ProviderUsageReport", makeUsageReport())).toEqual([]);
    expect(errors("ProviderUsageReport", ownUsageReport)).toEqual([]);
    expect(errors("ProviderUsageReport", superuserUsageReport)).toEqual([]);
    expect(errors("ProviderUsageReport", makeUsageReport({ granularity: "month", user: 7, apiKey: "none" }))).toEqual(
      [],
    );
  });

  it("billing, whatever its status", () => {
    expect(errors("ProviderBilling", makeBilling())).toEqual([]);
    const notConfigured = makeBilling({
      status: "not_configured",
      message: "Create the Secret first_example_admin_api_key.",
      fetchedAt: null,
      billedCost: 0,
      unrecordedCost: 0,
      days: [],
      lineItems: [],
      projects: [],
      apiKeys: [],
    });
    expect(errors("ProviderBilling", notConfigured)).toEqual([]);
  });

  it("model costs, and one model's", () => {
    expect(errors("ModelCostsReport", makeModelCosts())).toEqual([]);
    expect(errors("ModelCostDetailReport", makeModelCostDetail())).toEqual([]);
    expect(errors("ModelCostDetailReport", makeModelCostDetail({ price: null, pricesUrl: null }))).toEqual([]);
  });

  it("rejects what the backend never sends", () => {
    expect(errors("ProviderUsageReport", makeUsageReport({ granularity: "hour" as never }))).not.toEqual([]);
    expect(errors("ProviderUsageReport", makeUsageReport({ scope: "everyone" as never }))).not.toEqual([]);
    const { billing: _billing, ...withoutBilling } = makeUsageReport();
    expect(errors("ProviderUsageReport", withoutBilling)).not.toEqual([]);
    expect(errors("ProviderBilling", makeBilling({ status: "pending" as never }))).not.toEqual([]);
    const [source] = makeUsageReport().sources;
    expect(errors("ProviderUsageSource", { ...source, source: "workbench" })).not.toEqual([]);
  });
});
