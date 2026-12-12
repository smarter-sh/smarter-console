/**
 * The tables and names of the Class progress reports, built from the api's answers with @smarter/common/reports'
 * cells, so that they foot, print and download as every other report's do.
 *
 * - A class has one row per student, those who haven't started first (studentsTable), and its activity by day or week
 *   (classPeriodsTable).
 * - A student has their milestones (milestonesTable), their activity by day or week (studentPeriodsTable), their failed
 *   requests (failuresTable), and the resources that they own (./reports' resourcesTable).
 *
 * A student who is in two of a class's accounts has a row in each, and counts once in the totals, so the columns that
 * the two rows share aren't added up.
 */
import { gettext, interpolate } from "@smarter/common";
import {
  costCell,
  datedPeriods,
  formatWhen,
  integerCell,
  nameCell,
  periodRows,
  totalsRow,
  type MetricOption,
  type ReportCell,
  type ReportColumn,
  type ReportTable,
} from "@smarter/common/reports";

import type {
  ClassProgressPeriod,
  ClassProgressReport,
  StudentMilestone,
  StudentProgress,
  StudentProgressReport,
} from "../contract.gen";

import { blankCell } from "./reports";

/** The counts of a set of requests: a student's, a class's, or a period's. */
export type ProgressCounts = Pick<
  StudentProgress,
  "requests" | "prompts" | "manifestsApplied" | "rejected" | "platformErrors"
>;

/** A student's status, named. */
export function progressStatusNames(): Record<StudentProgress["status"], string> {
  return {
    not_started: gettext("Not started"),
    active: gettext("Active"),
    inactive: gettext("Inactive"),
    unknown: gettext("Unknown"),
  };
}

/** The milestones, named. */
export function milestoneNames(): Record<StudentMilestone["milestone"], string> {
  return {
    joined: gettext("Joined the account"),
    first_request: gettext("First request"),
    first_manifest: gettext("First manifest applied"),
    first_prompt: gettext("First prompt"),
    first_llmclient: gettext("First LLMClient"),
    first_deployment: gettext("First LLMClient deployed"),
  };
}

/** The columns of a set of requests' counts. */
export function countColumns(summable = true): ReportColumn[] {
  return [
    { header: gettext("Prompts"), csvHeader: "prompts", numeric: true, summable },
    { header: gettext("Manifests applied"), csvHeader: "manifests_applied", numeric: true, summable },
    { header: gettext("Requests"), csvHeader: "requests", numeric: true, summable },
    { header: gettext("Rejected"), csvHeader: "rejected", numeric: true, summable },
    { header: gettext("Platform errors"), csvHeader: "platform_errors", numeric: true, summable },
  ];
}

/** A set of requests' cells, in the counts' columns. */
export function countCells(counts: ProgressCounts): ReportCell[] {
  return [
    integerCell(counts.prompts),
    integerCell(counts.manifestsApplied),
    integerCell(counts.requests),
    integerCell(counts.rejected),
    integerCell(counts.platformErrors),
  ];
}

/** The metrics of a student's chart. */
export type StudentMetric = "requests" | "prompts" | "manifestsApplied";

/** The metrics of a student's chart, the first shown at first. */
export function studentMetrics(): MetricOption<StudentMetric>[] {
  return [
    { value: "requests", label: gettext("Requests") },
    { value: "prompts", label: gettext("Prompts") },
    { value: "manifestsApplied", label: gettext("Manifests applied") },
  ];
}

/** The metrics of a class's chart, the first shown at first. */
export function classMetrics(): MetricOption<StudentMetric | "activeStudents">[] {
  return [{ value: "activeStudents", label: gettext("Active students") }, ...studentMetrics()];
}

/** The day of something, in the browser's time zone, as a cell of a wide table, with its exact time in the CSV. */
export function dayCell(when: string | null, never = "—"): ReportCell {
  if (!when) return { text: never, csv: "" };
  return { text: new Date(when).toLocaleDateString(undefined, { dateStyle: "medium" }), csv: when };
}

/** Whether a student has several rows: one in each of a class's accounts that they are in. */
export function hasRepeatedStudents(report: ClassProgressReport): boolean {
  const usernames = new Set(report.students.map((student) => student.username));
  return usernames.size < report.students.length;
}

/** A class's students, as the api orders them. With onSelect, each username opens the student's progress. */
export function studentsTable(report: ClassProgressReport, onSelect?: (userProfileId: number) => void): ReportTable {
  const summable = !hasRepeatedStudents(report);
  const { includeChildren, totals } = report;
  const statusNames = progressStatusNames();
  const accountColumn: ReportColumn[] = includeChildren ? [{ header: gettext("Account"), csvHeader: "account" }] : [];
  const accountBlank = includeChildren ? [blankCell()] : [];
  return {
    title: gettext("Students"),
    csvName: "students",
    columns: [
      { header: gettext("Student"), csvHeader: "username" },
      { header: gettext("Name"), csvHeader: "name" },
      ...accountColumn,
      { header: gettext("Status"), csvHeader: "status" },
      { header: gettext("Last login"), csvHeader: "last_login" },
      { header: gettext("First prompt"), csvHeader: "first_prompt" },
      { header: gettext("Last active"), csvHeader: "last_active" },
      { header: gettext("Days active"), csvHeader: "days_active", numeric: true, summable: false },
      ...countColumns(summable),
      { header: gettext("LLMClients"), csvHeader: "llmclients", numeric: true },
      { header: gettext("Deployed"), csvHeader: "llmclients_deployed", numeric: true },
      { header: gettext("Cost"), csvHeader: "cost", numeric: true },
    ],
    rows: report.students.map((student) => [
      {
        text: student.inOtherAccounts ? `${student.username} *` : student.username,
        csv: student.username,
        onSelect: onSelect ? () => onSelect(student.userProfileId) : undefined,
      },
      nameCell(student.fullName),
      ...(includeChildren ? [nameCell(student.companyName)] : []),
      { text: statusNames[student.status], csv: student.status },
      dayCell(student.lastLogin, gettext("Never")),
      dayCell(student.firstPrompt),
      dayCell(student.lastActive),
      integerCell(student.daysActive),
      ...countCells(student),
      integerCell(student.llmclients),
      integerCell(student.llmclientsDeployed),
      costCell(student.cost),
    ]),
    totals: totalsRow([
      blankCell(),
      ...accountBlank,
      blankCell(),
      blankCell(),
      blankCell(),
      blankCell(),
      blankCell(),
      ...countCells(totals),
      integerCell(totals.llmclients),
      integerCell(totals.llmclientsDeployed),
      costCell(totals.cost),
    ]),
    empty: gettext("This class has no students."),
  };
}

/** The title, name and first column of a table of activity by day or week. */
function activityTable(granularity: "day" | "week"): Pick<ReportTable, "title" | "csvName" | "empty"> & {
  period: ReportColumn;
} {
  const isWeekly = granularity === "week";
  return {
    title: isWeekly ? gettext("Activity by week") : gettext("Activity by day"),
    csvName: `activity-by-${granularity}`,
    empty: gettext("No days in this range."),
    period: { header: isWeekly ? gettext("Week") : gettext("Day"), csvHeader: granularity },
  };
}

/** A class's activity by day or week, with the range's totals. A student who was active on two days is one student. */
export function classPeriodsTable(report: ClassProgressReport): ReportTable {
  const { period, ...table } = activityTable(report.granularity);
  const cells = (row: ClassProgressPeriod) => [integerCell(row.activeStudents), ...countCells(row)];
  return {
    ...table,
    columns: [
      period,
      { header: gettext("Active students"), csvHeader: "active_students", numeric: true, summable: false },
      ...countColumns(),
    ],
    rows: periodRows(datedPeriods(report.periods, report.granularity), report.granularity, cells),
    totals: totalsRow([blankCell(), ...countCells(report.totals)]),
  };
}

/** A student's activity by day or week, with the range's totals. */
export function studentPeriodsTable(report: StudentProgressReport): ReportTable {
  const { period, ...table } = activityTable(report.granularity);
  return {
    ...table,
    columns: [period, ...countColumns()],
    rows: periodRows(datedPeriods(report.periods, report.granularity), report.granularity, countCells),
    totals: totalsRow(countCells(report.student)),
  };
}

/** When a milestone was reached, as a cell: it may have been reached at a time that isn't known. */
function reachedCell(milestone: StudentMilestone): ReportCell {
  if (milestone.reachedAt) {
    return { text: formatWhen(milestone.reachedAt), csv: milestone.reachedAt };
  }
  if (milestone.reached) return { text: gettext("Reached, date unknown"), csv: "unknown" };
  return { text: gettext("Not yet"), csv: "" };
}

/** A student's milestones, in the order of a course. */
export function milestonesTable(report: StudentProgressReport): ReportTable {
  const names = milestoneNames();
  return {
    title: gettext("Milestones"),
    csvName: "milestones",
    columns: [
      { header: gettext("Milestone"), csvHeader: "milestone" },
      { header: gettext("Reached"), csvHeader: "reached_at" },
    ],
    rows: report.milestones.map((item) => [{ text: names[item.milestone], csv: item.milestone }, reachedCell(item)]),
    totals: totalsRow([
      {
        text: interpolate(gettext("%(reached)s of %(count)s"), {
          reached: report.milestones.filter((item) => item.reached).length,
          count: report.milestones.length,
        }),
        csv: report.milestones.filter((item) => item.reached).length,
      },
    ]),
    empty: gettext("No milestones."),
  };
}

/** A student's failed requests by kind of resource, command and HTTP status, the most first. */
export function failuresTable(report: StudentProgressReport): ReportTable {
  const { rejected, platformErrors } = report.student;
  return {
    title: gettext("Failed requests"),
    csvName: "failures",
    columns: [
      { header: gettext("Kind"), csvHeader: "thing" },
      { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("Status"), csvHeader: "status_code" },
      { header: gettext("Requests"), csvHeader: "requests", numeric: true },
    ],
    rows: report.failures.map((failure) => [
      nameCell(failure.thing),
      nameCell(failure.command),
      { text: String(failure.statusCode), csv: failure.statusCode },
      integerCell(failure.requests),
    ]),
    totals: totalsRow([blankCell(), blankCell(), integerCell(rejected + platformErrors)]),
    empty: gettext("No request failed in this range."),
  };
}

/** Why a progress report's range starts no earlier than a day: the backend deletes older requests. */
export function progressEarliestNote(earliest: string): string {
  return interpolate(gettext("Older requests are deleted, so a range starts no earlier than %(earliest)s."), {
    earliest,
  });
}
