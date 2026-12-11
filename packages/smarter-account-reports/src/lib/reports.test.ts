import { footingProblems } from "@smarter/common/reports";
import { describe, expect, it, vi } from "vitest";

import {
  makeAccountDetail,
  makeAccountSummary,
  makeBand,
  makeUser,
  makeUserDetail,
  makeUsersReport,
} from "@/mocks/fixtures";

import {
  activityTable,
  addressText,
  bandName,
  bandTable,
  lastActivityCell,
  lastLoginCell,
  monthsTable,
  resourceCountsTable,
  resourcesTable,
  statusCell,
  subtotalsTable,
  summaryTable,
  usersCsvTable,
  usersFootingProblems,
} from "./reports";

describe("the user list's tables", () => {
  it("foot: each band's users to its subtotals, and the bands to the totals", () => {
    const report = makeUsersReport();
    expect(usersFootingProblems(report)).toEqual([]);
    expect(footingProblems([usersCsvTable(report)])).toEqual([]);
  });

  it("say when a band doesn't foot", () => {
    const report = makeUsersReport();
    const band = report.accounts[0];
    report.accounts[0] = { ...band, totals: { ...band.totals, requests: band.totals.requests + 1 } };
    expect(usersFootingProblems(report)).not.toEqual([]);
  });

  it("have a row per user, by account", () => {
    const report = makeUsersReport();
    const table = bandTable(report.accounts[0]);
    expect(table.title).toBe("Acme University");
    expect(table.rows.map((row) => row[0].text)).toEqual(["ada", "grace"]);
    expect(table.rows[1][2].text).toBe("Inactive");
    expect(table.rows[1][3].text).toBe("Never");
    expect(subtotalsTable(report).rows).toHaveLength(2);
    const csv = usersCsvTable(report);
    expect(csv.rows.map((row) => row[0].csv)).toEqual(["Acme University", "Acme University", "Globex Bootcamp"]);
    expect(csv.rows[0][6].csv).toBe("yes");
    expect(csv.rows[1][6].csv).toBe("no");
  });

  it("name an account without a company name by its number", () => {
    const band = makeBand(3, "", [makeUser()]);
    expect(bandName(band)).toBe(band.accountNumber);
  });

  it("write the cells", () => {
    expect(statusCell(true).csv).toBe("active");
    expect(lastLoginCell("2026-12-08T17:30:00Z").csv).toBe("2026-12-08T17:30:00Z");
    expect(lastActivityCell(null).text).toBe("Never");
  });
});

describe("a user's detail's tables", () => {
  it("foot: the months to their totals", () => {
    const report = makeUserDetail();
    expect(footingProblems([monthsTable(report)])).toEqual([]);
    expect(monthsTable(report).rows).toHaveLength(3);
  });

  it("list the resources, counted, without adding up their usage", () => {
    const table = resourcesTable(makeUserDetail());
    expect(table.rows.map((row) => row[1].text)).toEqual(["course_helper", "course_cli", "openai_key"]);
    expect(table.totals?.[1].text).toBe("3 resources");
    expect(footingProblems([table])).toEqual([]);
  });
});

describe("the account summary's table", () => {
  it("foots, with a row per account", () => {
    const report = makeAccountSummary();
    const table = summaryTable(report);
    expect(footingProblems([table])).toEqual([]);
    expect(table.rows.map((row) => row[0].text)).toEqual(["Acme University", "Globex Bootcamp"]);
    expect(table.rows[1][3].text).toBe("Never");
    expect(table.rows[0][4].csv).toBe(3);
    expect(table.rows[0][0].onSelect).toBeUndefined();
  });

  it("opens an account from its company name", () => {
    const onSelectAccount = vi.fn();
    const table = summaryTable(makeAccountSummary(), onSelectAccount);
    table.rows[1][0].onSelect?.();
    expect(onSelectAccount).toHaveBeenCalledWith(2);
  });
});

describe("an account's detail's tables", () => {
  it("foot: the months, and the resources that it has", () => {
    const report = makeAccountDetail();
    const resources = resourceCountsTable(report);
    expect(footingProblems([monthsTable(report), resources])).toEqual([]);
    expect(resources.rows.map((row) => row[0].text)).toEqual(["LLMClient", "Secret"]);
  });

  it("list the latest commands, counted", () => {
    const table = activityTable(makeAccountDetail());
    expect(table.rows.map((row) => row[1].text)).toEqual(["ada", "Anonymous"]);
    expect(table.rows[0][5].csv).toBe(1053);
    expect(table.rows[1][5].text).toBe("");
    expect(table.totals?.[1].text).toBe("2 commands");
    expect(footingProblems([table])).toEqual([]);
  });

  it("say why there is no activity", () => {
    const off = activityTable(makeAccountDetail({ activity: [], journalEnabled: false }));
    expect(off.empty).toBe("The journal is off, so there is no recent activity to show.");
    const quiet = activityTable(makeAccountDetail({ activity: [] }));
    expect(quiet.empty).toBe("No recent activity.");
    const undated = activityTable(
      makeAccountDetail({
        activity: [
          { createdAt: null, username: "ada", thing: "Secret", command: "delete", statusCode: 200, totalTokens: null },
        ],
      }),
    );
    expect(undated.rows[0][0].text).toBe("");
  });
});

describe("addressText", () => {
  it("leaves out the empty parts", () => {
    expect(addressText(makeAccountDetail())).toBe("1 Campus Way, Vancouver, BC, CA");
    const blank = { address1: "", address2: " ", city: "", state: "", postalCode: "", country: "" };
    expect(addressText(makeAccountDetail(blank))).toBe("");
  });
});
