import { footingProblems, tableCsv } from "@smarter/common/reports";
import { describe, expect, it, vi } from "vitest";

import { activeStudent, makeClassProgress, makeStudentProgress } from "@/mocks/fixtures";

import { classPeriodsTable, failuresTable, milestonesTable, studentPeriodsTable, studentsTable } from "./progress";

describe("a class's tables", () => {
  it("foot, by day and by week", () => {
    for (const granularity of ["day", "week"] as const) {
      const report = makeClassProgress({ granularity });
      expect(footingProblems([studentsTable(report), classPeriodsTable(report)])).toEqual([]);
    }
    expect(classPeriodsTable(makeClassProgress({ granularity: "week" })).title).toBe("Activity by week");
  });

  it("open each student, and mark those of other accounts in the table but not in the CSV", () => {
    const onSelect = vi.fn();
    const table = studentsTable(makeClassProgress(), onSelect);
    expect(table.rows.map((row) => row[0].text)).toEqual(["grace", "ada *"]);
    for (const row of table.rows) row[0].onSelect?.();
    expect(onSelect.mock.calls).toEqual([[8], [7]]);
    const lines = tableCsv(table).split("\n");
    expect(lines[0]).toBe(
      "username,name,status,last_login,first_prompt,last_active,days_active,prompts,manifests_applied,requests," +
        "rejected,platform_errors,llmclients,llmclients_deployed,cost",
    );
    expect(lines[1]).toBe("grace,Grace Hopper,not_started,,,,0,0,0,0,0,0,0,0,0");
    expect(lines[2]).toMatch(/^ada,/);
    // the table has the day, and the CSV the exact time.
    expect(table.rows[1][5].text).toBe("Dec 10, 2026");
    expect(lines[2]).toContain("2026-12-10T16:00:00Z");
  });

  it("don't add up the requests of a student who is in two of its accounts", () => {
    const again = { ...activeStudent, userProfileId: 17, companyName: "Globex Bootcamp", llmclients: 0 };
    const other = { ...again, llmclientsDeployed: 0, cost: 0 };
    const report = makeClassProgress({ includeChildren: true, students: [activeStudent, other] });
    const table = studentsTable(report);
    expect(table.columns[2].header).toBe("Account");
    expect(table.rows.map((row) => row[2].text)).toEqual(["Acme University", "Globex Bootcamp"]);
    expect(footingProblems([table])).toEqual([]);
  });
});

describe("a student's tables", () => {
  it("foot", () => {
    const report = makeStudentProgress();
    expect(footingProblems([studentPeriodsTable(report), failuresTable(report)])).toEqual([]);
  });

  it("say when each milestone was reached, if it was", () => {
    const [joined, , , , , deployed] = makeStudentProgress().milestones;
    const milestones = [joined, deployed, { milestone: "first_prompt" as const, reached: false, reachedAt: null }];
    const table = milestonesTable(makeStudentProgress({ milestones }));
    expect(table.rows.map((row) => row[1].csv)).toEqual(["2026-11-30T10:00:00Z", "unknown", ""]);
    expect(table.rows.map((row) => row[1].text).slice(1)).toEqual(["Reached, date unknown", "Not yet"]);
    expect(table.totals?.[1].text).toBe("2 of 3");
  });
});
