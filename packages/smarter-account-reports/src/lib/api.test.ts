import { describe, expect, it } from "vitest";

import { sessionContext } from "@/mocks/fixtures";
import { errorHandlers, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import {
  accountDetailUrl,
  choicesUrl,
  classProgressUrl,
  detailUrl,
  fetchAccountChoices,
  fetchAccountDetail,
  fetchAccountSummary,
  fetchClassProgress,
  fetchStudentProgress,
  fetchUserDetail,
  fetchUsers,
  studentProgressUrl,
  summaryUrl,
  usersUrl,
} from "./api";

describe("the urls", () => {
  it("leave out empty parameters, and trim the filters", () => {
    expect(usersUrl("")).toBe("/api/web/account/reports/users/");
    expect(usersUrl("  Acme ")).toBe("/api/web/account/reports/users/?account=Acme");
    expect(choicesUrl(" ")).toBe("/api/web/account/reports/accounts/");
    expect(choicesUrl("Glo")).toBe("/api/web/account/reports/accounts/?q=Glo");
    expect(detailUrl(7, {})).toBe("/api/web/account/reports/user/7/");
    expect(detailUrl(7, { start: "2026-01-01", end: "2026-02-01" })).toBe(
      "/api/web/account/reports/user/7/?start=2026-01-01&end=2026-02-01",
    );
    expect(summaryUrl({})).toBe("/api/web/account/reports/account-summary/");
    expect(summaryUrl({ month: "2026-11", account: " Acme " })).toBe(
      "/api/web/account/reports/account-summary/?month=2026-11&account=Acme",
    );
    expect(accountDetailUrl(3, {})).toBe("/api/web/account/reports/account/3/");
    expect(accountDetailUrl(3, { start: "2026-01-01", end: "2026-02-01" })).toBe(
      "/api/web/account/reports/account/3/?start=2026-01-01&end=2026-02-01",
    );
    expect(classProgressUrl({ granularity: "day" })).toBe("/api/web/account/reports/class-progress/");
    expect(
      classProgressUrl({ account: 3, includeChildren: true, includeAdministrators: true, granularity: "week" }),
    ).toBe(
      "/api/web/account/reports/class-progress/?granularity=week&account=3&includeChildren=true&includeAdministrators=true",
    );
    expect(studentProgressUrl(7, { start: "2026-12-01", end: "2026-12-11" })).toBe(
      "/api/web/account/reports/student-progress/7/?start=2026-12-01&end=2026-12-11",
    );
  });
});

describe("the fetches", () => {
  it("return the api's answers", async () => {
    server.use(...handlers());
    expect((await fetchUsers(sessionContext, "globex")).accounts).toHaveLength(1);
    expect((await fetchAccountChoices(sessionContext, "acme")).accounts).toHaveLength(1);
    expect((await fetchUserDetail(sessionContext, 7, {})).username).toBe("ada");
    expect((await fetchAccountSummary(sessionContext, { month: "2026-10" })).month).toBe("2026-10");
    expect((await fetchAccountDetail(sessionContext, 1, {})).companyName).toBe("Acme University");
    expect((await fetchClassProgress(sessionContext, { account: 2 })).companyName).toBe("Globex Bootcamp");
    expect((await fetchStudentProgress(sessionContext, 7, {})).student.username).toBe("ada");
  });

  it("throw the server's message", async () => {
    server.use(...errorHandlers);
    await expect(fetchUsers(sessionContext, "")).rejects.toThrow("Database unavailable");
    await expect(fetchUserDetail(sessionContext, 7, {})).rejects.toThrow("User 7 not found.");
    await expect(fetchAccountDetail(sessionContext, 1, {})).rejects.toThrow("Account 1 not found.");
  });
});
