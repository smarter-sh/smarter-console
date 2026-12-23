/**
 * The contract between the console and the Smarter backend: contract/console-session.schema.json, which the
 * backend generates from its Pydantic models (smarter.apps.backoffice.console.session.contract).
 *
 * - src/contract.gen.ts, the TypeScript types, must be generated from the current schema.
 * - The test fixtures must match it, so that the tests can't pass against data that the backend never sends.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

import {
  accountBelowDetail,
  accountDetail,
  countryRegions,
  memberDetail,
  newAccountsOptions,
  newUsersOptions,
  ownAccountDetail,
  readOnlyDetail,
  sharedResourcesInUse,
  sharingMap,
  staffSession,
  superuserDetail,
  userDetail,
  userPermissionMap,
  userSession,
  visitorSession,
} from "@/mocks/fixtures";

const root = path.resolve(import.meta.dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(root, "contract", "console-session.schema.json"), "utf-8"));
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
  it("sessions", () => {
    expect(errors("ConsoleSession", visitorSession)).toEqual([]);
    expect(errors("ConsoleSession", userSession)).toEqual([]);
    expect(errors("ConsoleSession", staffSession)).toEqual([]);
  });

  it("the Add New Account page's options", () => {
    expect(errors("NewAccountsOptions", newAccountsOptions)).toEqual([]);
    expect(errors("Regions", countryRegions.CA)).toEqual([]);
  });

  it("the Add New User page's options", () => {
    expect(errors("NewUsersOptions", newUsersOptions)).toEqual([]);
  });

  it("the Account and Users pages' account and users", () => {
    expect(errors("AccountDetail", accountDetail)).toEqual([]);
    expect(errors("AccountDetail", ownAccountDetail)).toEqual([]);
    expect(errors("AccountDetail", accountBelowDetail)).toEqual([]);
    expect(errors("SharedResourcesInUse", sharedResourcesInUse)).toEqual([]);
    expect(errors("SharingMap", sharingMap("", true))).toEqual([]);
    expect(errors("SharingMap", sharingMap("3141-5926-5359", false))).toEqual([]);
    for (const role of ["user", "staff", "superuser"] as const) {
      const settings = { role, isActive: role !== "staff", isAccountAdmin: true, isTest: true };
      expect(errors("UserPermissionMap", userPermissionMap(settings))).toEqual([]);
    }
    for (const detail of [userDetail, memberDetail, readOnlyDetail, superuserDetail]) {
      expect(errors("UserDetail", detail)).toEqual([]);
    }
  });

  it("rejects what the backend never sends", () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { welcome, ...withoutWelcome } = userSession;
    expect(errors("ConsoleSession", withoutWelcome)).not.toEqual([]);
    expect(errors("ConsoleSession", { ...visitorSession, extra: true })).not.toEqual([]);
  });
});
