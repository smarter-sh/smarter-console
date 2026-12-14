/** Reading users from CSV files and spreadsheets' cells, and filling in their usernames. */
import { describe, expect, it } from "vitest";

import { duplicateRowIds, isBlank, makeRow, parseNewUsers, suggestUsername, withUsernames } from "@/lib/newUsers";

describe("parseNewUsers", () => {
  it("reads columns in any order by their names, and ignores the others", () => {
    const [row] = parseNewUsers(
      "Last Name,Student ID,E-mail,First_Name,Role,Password\nLovelace,7,ada@example.com,Ada,Admin,pass word\n",
    );
    expect(row).toMatchObject({
      email: "ada@example.com",
      username: "",
      firstName: "Ada",
      lastName: "Lovelace",
      password: "pass word",
      role: "staff",
    });
  });

  it("reads rows without a header: email, username, first name and last name", () => {
    const rows = parseNewUsers("ada@example.com \talovelace\tAda\tLovelace\ngrace@example.com\tghopper\tGrace\tHopper");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ email: "ada@example.com", username: "alovelace", role: "user", password: "" });
  });

  it("reads three columns as an email address and a name", () => {
    expect(parseNewUsers("ada@example.com,Ada,Lovelace")[0]).toMatchObject({
      username: "",
      firstName: "Ada",
      lastName: "Lovelace",
    });
  });

  it("reads each role, and takes an unknown one for a user", () => {
    const rows = parseNewUsers(
      "email,role\na@example.com,superuser\nb@example.com,Staff\nc@example.com,student\nd@example.com",
    );
    expect(rows.map((row) => row.role)).toEqual(["superuser", "staff", "user", "user"]);
  });

  it("reads who administers the account, and who is a test user", () => {
    const rows = parseNewUsers("email,is_account_admin,is_test\na@example.com,Yes,\nb@example.com,no,TRUE");
    expect(rows.map((row) => [row.isAccountAdmin, row.isTest])).toEqual([
      [true, false],
      [false, true],
    ]);
  });

  it("reads who is emailed their password, and otherwise goes by the platform", () => {
    const text = "email,send_password_email\na@example.com,yes\nb@example.com,No\nc@example.com,";
    expect(parseNewUsers(text).map((row) => row.sendPasswordEmail)).toEqual([true, false, false]);
    expect(parseNewUsers(text, true).map((row) => row.sendPasswordEmail)).toEqual([true, false, true]);
    expect(parseNewUsers("ada@example.com,Ada,Lovelace", true)[0].sendPasswordEmail).toBe(true);
  });

  it("refuses text without users, or with columns that it can't recognize", () => {
    expect(() => parseNewUsers(" \n")).toThrow("There are no users in it.");
    expect(() => parseNewUsers("email,first name\n")).toThrow("There are no users in it.");
    expect(() => parseNewUsers("Ada,Lovelace,ada@example.com")).toThrow("Its columns weren't recognized.");
  });
});

describe("usernames", () => {
  it("are the first initial and the last name, in plain letters", () => {
    expect(suggestUsername("Ada", "Lovelace")).toBe("alovelace");
    expect(suggestUsername("Élodie", "O'Brien-Núñez")).toBe("eobriennunez");
    expect(suggestUsername("", "")).toBe("");
  });

  it("are filled in where missing, without repeating one, and blank rows are dropped", () => {
    const rows = [
      makeRow({ firstName: "Jia", lastName: "Chen" }),
      makeRow(),
      makeRow({ firstName: "Jun", lastName: "Chen" }),
      makeRow({ username: "JChen", email: "j@example.com" }),
      makeRow({ email: "nameless@example.com" }),
    ];
    expect(withUsernames(rows).map((row) => row.username)).toEqual(["jchen2", "jchen3", "JChen", ""]);
  });
});

describe("rows", () => {
  it("are duplicates when an earlier one has the same username or email address, in any case", () => {
    const rows = [
      makeRow({ username: "ada", email: "ada@example.com" }),
      makeRow({ username: "ADA", email: "x@example.com" }),
      makeRow({ username: "y", email: "Ada@Example.com " }),
      makeRow({ username: "z" }),
      makeRow({ username: "w" }),
    ];
    expect([...duplicateRowIds(rows)]).toEqual([rows[1].id, rows[2].id]);
  });

  it("are blank until something other than the role is entered", () => {
    expect(isBlank(makeRow({ role: "staff", email: " " }))).toBe(true);
    expect(isBlank(makeRow({ firstName: "Ada" }))).toBe(false);
  });
});
