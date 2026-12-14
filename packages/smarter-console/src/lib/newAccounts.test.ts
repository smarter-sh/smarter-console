/** Reading accounts from CSV files and spreadsheets' cells. */
import { describe, expect, it } from "vitest";

import {
  duplicateAccountIds,
  isBlankAccount,
  makeAccountRow,
  parseNewAccounts,
  regionalDefaults,
  shareAudiences,
} from "@/lib/newAccounts";
import { administeredAccounts, newAccountsOptions } from "@/mocks/fixtures";

const { defaults } = newAccountsOptions;

describe("parseNewAccounts", () => {
  it("reads columns in any order by their names, and ignores the others", () => {
    const [row] = parseNewAccounts("Account Number,Term,Company_Name\n1111-2222-3333,Fall,Physics\n", defaults);
    expect(row).toMatchObject({ companyName: "Physics", accountNumber: "1111-2222-3333" });
  });

  it("reads every field, and leaves the default of an empty cell", () => {
    const header =
      "company_name,parent,share_scope,use_shared_resources,is_active,country,language,timezone,currency,phone_number,zip";
    const [first, second] = parseNewAccounts(
      `${header}\nPhysics,3141-5926-5359,SELF,no,No,CA,fr-CA,America/Vancouver,CAD,604-555-0100,V6T 1Z4\nChemistry`,
      defaults,
    );
    expect(first).toMatchObject({
      parent: "3141-5926-5359",
      shareScope: "self",
      useSharedResources: false,
      isActive: false,
      country: "CA",
      language: "fr-CA",
      timezone: "America/Vancouver",
      currency: "CAD",
      phoneNumber: "604-555-0100",
      postalCode: "V6T 1Z4",
    });
    const switches = { useSharedResources: true, isActive: true };
    expect(second).toMatchObject({ companyName: "Chemistry", parent: "", shareScope: "", ...switches, ...defaults });
  });

  it("reads rows without a header: the company name, and maybe the account number", () => {
    const rows = parseNewAccounts("Company 1\t1111-2222-3333\nCompany 2", defaults);
    expect(rows[0]).toMatchObject({ companyName: "Company 1", accountNumber: "1111-2222-3333" });
    expect(rows[1]).toMatchObject({ companyName: "Company 2", accountNumber: "" });
  });

  it("keeps the commas of copied cells", () => {
    const rows = parseNewAccounts("Physics, Fall\nPhysics, Spring", defaults, "\t");
    expect(rows.map((row) => row.companyName)).toEqual(["Physics, Fall", "Physics, Spring"]);
  });

  it("refuses text without accounts, or with columns that it can't recognize", () => {
    expect(() => parseNewAccounts(" \n", defaults)).toThrow("There are no accounts in it.");
    expect(() => parseNewAccounts("company name\n", defaults)).toThrow("There are no accounts in it.");
    expect(() => parseNewAccounts("Physics,Fall,2026", defaults)).toThrow("Its columns weren't recognized.");
  });
});

describe("rows", () => {
  it("are duplicates when an earlier one has the same company name, in any case, or account number", () => {
    const rows = [
      makeAccountRow(defaults, { companyName: "Physics", accountNumber: "1111-2222-3333" }),
      makeAccountRow(defaults, { companyName: "PHYSICS " }),
      makeAccountRow(defaults, { companyName: "Chemistry", accountNumber: "1111-2222-3333" }),
      makeAccountRow(defaults, { companyName: "Biology" }),
    ];
    expect([...duplicateAccountIds(rows)]).toEqual([rows[1].id, rows[2].id]);
  });

  it("are blank until something is entered", () => {
    expect(isBlankAccount(makeAccountRow(defaults, { companyName: " " }))).toBe(true);
    expect(isBlankAccount(makeAccountRow(defaults, { accountNumber: "1" }))).toBe(false);
  });
});

describe("shareAudiences", () => {
  it("are nobody, the account's own, and those under each account above it", () => {
    expect(shareAudiences(null, newAccountsOptions).map((audience) => audience.value)).toEqual(["", "self"]);
    expect(shareAudiences(administeredAccounts[1], newAccountsOptions).map((audience) => audience.label)).toEqual([
      "Nobody else",
      "The accounts under this one",
      "Every account under Engines IT",
      "Every account under Analytical Engines",
    ]);
  });

  it("are everyone too, for a superuser", () => {
    const everyone = { accountNumber: "2718-2818-0000", name: "Smarter" };
    const audiences = shareAudiences(null, { ...newAccountsOptions, everyone });
    expect(audiences.at(-1)).toEqual({ value: "2718-2818-0000", label: "Every account on the platform" });
  });
});

describe("regionalDefaults", () => {
  it("have the browser's country and its currency", () => {
    expect(regionalDefaults(newAccountsOptions, "CA")).toEqual({ ...defaults, country: "CA", currency: "CAD" });
    expect(regionalDefaults(newAccountsOptions)).toEqual({ ...defaults, country: "US", currency: "USD" });
  });

  it("are the platform's when the country, or its currency, isn't offered", () => {
    expect(regionalDefaults(newAccountsOptions, undefined)).toEqual({ ...defaults, country: "US", currency: "USD" });
    expect(regionalDefaults(newAccountsOptions, "FR")).toEqual(newAccountsOptions.defaults);
    expect(regionalDefaults({ ...newAccountsOptions, currencies: ["USD"] }, "CA")).toEqual(newAccountsOptions.defaults);
  });
});
