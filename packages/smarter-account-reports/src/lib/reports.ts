/**
 * The tables of the account reports, built from the api's answers with @smarter/common/reports' cells, so that they
 * foot, print and download as every other report's do.
 *
 * - The user list is banded: each account's users, then its subtotals (bandTable). The bands' subtotals add up to the
 *   report's totals (subtotalsTable), and its CSV is one flat table, with each user's account (usersCsvTable).
 * - A user's detail has their usage by month (monthsTable), which foots, and the resources that they own
 *   (resourcesTable), whose usage doesn't: a resource's usage is every call that used it, whoever made it.
 * - The account summary is one row per account, with its users and its usage in the month (summaryTable). Its rows
 *   add up to its totals.
 * - An account's detail has its usage by month (monthsTable, as a user's), how many of each kind of resource it has
 *   (resourceCountsTable), and its users' latest commands (activityTable).
 */
import { gettext, interpolate, ngettext } from "@smarter/common";
import {
  costCell,
  footingProblems,
  formatWhen,
  integerCell,
  nameCell,
  periodName,
  totalsRow,
  type MetricOption,
  type ReportCell,
  type ReportColumn,
  type ReportTable,
} from "@smarter/common/reports";

import type {
  AccountDetailReport,
  AccountSummaryReport,
  AccountUser,
  AccountUsersBand,
  AccountUsersReport,
  UserDetailReport,
  UserUsageMonth,
  UserUsageTotals,
} from "../contract.gen";

/** The name of the reports' subject, for their CSV files' names. */
export const SUBJECT_NAME = "users";

/** The usage columns of every table: calls, tokens and cost. */
export function usageColumns(summable = true): ReportColumn[] {
  return [
    { header: gettext("Requests"), csvHeader: "requests", numeric: true, summable },
    { header: gettext("Tokens"), csvHeader: "total_tokens", numeric: true, summable },
    { header: gettext("Cost"), csvHeader: "cost", numeric: true, summable },
  ];
}

/** A usage's cells, in the usage columns. */
export function usageCells(usage: UserUsageTotals): ReportCell[] {
  return [integerCell(usage.requests), integerCell(usage.totalTokens), costCell(usage.cost)];
}

/** A cost, in USD, as the figures write it. */
export function usageCostText(cost: number): string {
  return costCell(cost).text;
}

/** A blank cell: no figure, and no total. */
export function blankCell(): ReportCell {
  return { text: "", csv: "" };
}

/** Whether a user may sign in, as a cell. */
export function statusCell(isActive: boolean): ReportCell {
  if (isActive) return { text: gettext("Active"), csv: "active" };
  return { text: gettext("Inactive"), csv: "inactive" };
}

/** When a user last signed in, as a cell: "Never" if they haven't. */
export function lastLoginCell(lastLogin: string | null): ReportCell {
  if (!lastLogin) return { text: gettext("Never"), csv: "" };
  return { text: formatWhen(lastLogin), csv: lastLogin };
}

/** The metrics that a user's chart of months offers. */
export type ChartMetric = "requests" | "totalTokens" | "cost";

/** The metrics of a user's chart of months, the first shown at first. */
export const CHART_METRICS: MetricOption<ChartMetric>[] = [
  { value: "cost", label: gettext("Cost") },
  { value: "requests", label: gettext("Requests") },
  { value: "totalTokens", label: gettext("Tokens") },
];

/** The columns of a band of the user list. */
export function bandColumns(): ReportColumn[] {
  return [
    { header: gettext("User"), csvHeader: "username" },
    { header: gettext("Name"), csvHeader: "name" },
    { header: gettext("Status"), csvHeader: "status" },
    { header: gettext("Last login"), csvHeader: "last_login" },
    ...usageColumns(),
  ];
}

/** A user's row of a band. */
export function userRow(user: AccountUser): ReportCell[] {
  return [
    nameCell(user.username),
    nameCell(user.fullName),
    statusCell(user.isActive),
    lastLoginCell(user.lastLogin),
    ...usageCells(user),
  ];
}

/** An account's name, as its band's heading: its company name, or its number when it has none. */
export function bandName(band: AccountUsersBand): string {
  if (band.companyName) return band.companyName;
  return band.accountNumber;
}

/** An account's band of the user list: its users, by username, and its subtotals. */
export function bandTable(band: AccountUsersBand): ReportTable {
  return {
    title: bandName(band),
    csvName: `account-${band.accountNumber}`,
    columns: bandColumns(),
    rows: band.users.map(userRow),
    totals: totalsRow([blankCell(), blankCell(), blankCell(), ...usageCells(band.totals)]),
    empty: gettext("This account has no users."),
  };
}

/** The bands' subtotals, which add up to the report's totals. */
export function subtotalsTable(report: AccountUsersReport): ReportTable {
  return {
    title: gettext("Usage by account"),
    csvName: "usage-by-account",
    columns: [{ header: gettext("Account"), csvHeader: "account" }, ...usageColumns()],
    rows: report.accounts.map((band) => [nameCell(bandName(band)), ...usageCells(band.totals)]),
    totals: totalsRow(usageCells(report.totals)),
    empty: gettext("No users match."),
  };
}

/**
 * The user list's footing: each band's users against its subtotals, and the subtotals against the report's totals.
 *
 * @param report - The user list.
 * @returns One line per column that doesn't foot, or none.
 */
export function usersFootingProblems(report: AccountUsersReport): string[] {
  const tables = report.accounts.map(bandTable);
  tables.push(subtotalsTable(report));
  return footingProblems(tables);
}

/** The user list as one flat table, each user with their account: its CSV. */
export function usersCsvTable(report: AccountUsersReport): ReportTable {
  const rows: ReportCell[][] = [];
  for (const band of report.accounts) {
    for (const user of band.users) {
      rows.push([
        nameCell(band.companyName),
        nameCell(band.accountNumber),
        nameCell(user.username),
        nameCell(user.fullName),
        nameCell(user.email),
        statusCell(user.isActive),
        { text: user.isAccountAdmin ? gettext("Yes") : gettext("No"), csv: user.isAccountAdmin ? "yes" : "no" },
        { text: formatWhen(user.dateJoined), csv: user.dateJoined },
        lastLoginCell(user.lastLogin),
        ...usageCells(user),
      ]);
    }
  }
  // the columns before the usage, but the first, which the totals row names.
  const blanks = Array.from({ length: 8 }, blankCell);
  return {
    title: gettext("Users"),
    csvName: "users",
    columns: [
      { header: gettext("Account"), csvHeader: "account" },
      { header: gettext("Account number"), csvHeader: "account_number" },
      { header: gettext("User"), csvHeader: "username" },
      { header: gettext("Name"), csvHeader: "name" },
      { header: gettext("Email"), csvHeader: "email" },
      { header: gettext("Status"), csvHeader: "status" },
      { header: gettext("Administrator"), csvHeader: "account_admin" },
      { header: gettext("Joined"), csvHeader: "date_joined" },
      { header: gettext("Last login"), csvHeader: "last_login" },
      ...usageColumns(),
    ],
    rows,
    totals: totalsRow([...blanks, ...usageCells(report.totals)]),
    empty: gettext("No users match."),
  };
}

/** A user's, or an account's, usage by month, oldest first, with the months' totals. */
export function monthsTable(report: { months: UserUsageMonth[]; totals: UserUsageTotals }): ReportTable {
  return {
    title: gettext("Usage by month"),
    csvName: "usage-by-month",
    columns: [{ header: gettext("Month"), csvHeader: "month" }, ...usageColumns()],
    rows: report.months.map((month) => [nameCell(periodName(month, "month")), ...usageCells(month)]),
    totals: totalsRow(usageCells(report.totals)),
    empty: gettext("No months in this range."),
  };
}

/**
 * The resources that a user owns, by kind and name, with each one's lifetime usage. Their usage isn't added up: a
 * resource's usage is every call that used it, whoever made it.
 */
export function resourcesTable(report: Pick<UserDetailReport, "resources">): ReportTable {
  const count = report.resources.length;
  const countText = interpolate(ngettext("%(count)s resource", "%(count)s resources", count), { count });
  return {
    title: gettext("Resources owned"),
    csvName: "resources",
    columns: [
      { header: gettext("Kind"), csvHeader: "kind" },
      { header: gettext("Name"), csvHeader: "name" },
      { header: gettext("Created"), csvHeader: "created_at" },
      ...usageColumns(false),
    ],
    rows: report.resources.map((resource) => [
      nameCell(resource.kind),
      nameCell(resource.name),
      { text: formatWhen(resource.createdAt), csv: resource.createdAt },
      ...usageCells(resource),
    ]),
    totals: totalsRow([{ text: countText, csv: count }, blankCell(), blankCell(), blankCell(), blankCell()]),
    empty: gettext("This user owns no resources."),
  };
}

/** When an account was last active, as a cell: "Never" if it hasn't been. */
export function lastActivityCell(lastActivity: string | null): ReportCell {
  if (!lastActivity) return { text: gettext("Never"), csv: "" };
  return { text: formatWhen(lastActivity), csv: lastActivity };
}

/**
 * The account summary: one row per account, by company name, with its users and its usage in the month. With
 * onSelectAccount, each company name opens the account's detail.
 */
export function summaryTable(report: AccountSummaryReport, onSelectAccount?: (accountId: number) => void): ReportTable {
  return {
    title: interpolate(gettext("Accounts, %(month)s"), { month: periodName(report, "month") }),
    csvName: "account-summary",
    columns: [
      { header: gettext("Account"), csvHeader: "account" },
      { header: gettext("Account number"), csvHeader: "account_number" },
      { header: gettext("Created"), csvHeader: "created_at" },
      { header: gettext("Last activity"), csvHeader: "last_activity" },
      { header: gettext("Users"), csvHeader: "users", numeric: true },
      ...usageColumns(),
    ],
    rows: report.accounts.map((row) => [
      {
        ...nameCell(row.companyName || row.accountNumber),
        onSelect: onSelectAccount ? () => onSelectAccount(row.accountId) : undefined,
      },
      nameCell(row.accountNumber),
      { text: formatWhen(row.createdAt), csv: row.createdAt },
      lastActivityCell(row.lastActivity),
      integerCell(row.users),
      ...usageCells(row),
    ]),
    totals: totalsRow([blankCell(), blankCell(), blankCell(), integerCell(report.users), ...usageCells(report.totals)]),
    empty: gettext("No accounts to show."),
  };
}

/** How many of each kind of resource an account has, by kind: the kinds that it has none of aren't listed. */
export function resourceCountsTable(report: AccountDetailReport): ReportTable {
  const owned = report.resources.filter((resource) => resource.count > 0);
  return {
    title: gettext("Resources"),
    csvName: "resources",
    columns: [
      { header: gettext("Kind"), csvHeader: "kind" },
      { header: gettext("Count"), csvHeader: "count", numeric: true },
    ],
    rows: owned.map((resource) => [nameCell(resource.kind), integerCell(resource.count)]),
    totals: null,
    empty: gettext("This account has no resources."),
  };
}

/** An account's users' latest commands that change something or use tokens, newest first. */
export function activityTable(report: AccountDetailReport): ReportTable {
  const count = report.activity.length;
  const countText = interpolate(ngettext("%(count)s command", "%(count)s commands", count), { count });
  return {
    title: gettext("Recent activity"),
    csvName: "activity",
    columns: [
      { header: gettext("When"), csvHeader: "created_at" },
      { header: gettext("User"), csvHeader: "username" },
      { header: gettext("Kind"), csvHeader: "thing" },
      { header: gettext("Command"), csvHeader: "command" },
      { header: gettext("Status"), csvHeader: "status_code" },
      { header: gettext("Tokens"), csvHeader: "total_tokens", numeric: true, summable: false },
    ],
    rows: report.activity.map((item) => [
      item.createdAt ? { text: formatWhen(item.createdAt), csv: item.createdAt } : blankCell(),
      nameCell(item.username ?? gettext("Anonymous")),
      nameCell(item.thing),
      nameCell(item.command),
      { text: String(item.statusCode), csv: item.statusCode },
      item.totalTokens === null ? blankCell() : integerCell(item.totalTokens),
    ]),
    totals: totalsRow([{ text: countText, csv: count }, blankCell(), blankCell(), blankCell(), blankCell()]),
    empty: report.journalEnabled
      ? gettext("No recent activity.")
      : gettext("The journal is off, so there is no recent activity to show."),
  };
}

/** An account's address, on one line, without its empty parts. */
export function addressText(report: AccountDetailReport): string {
  const parts = [report.address1, report.address2, report.city, report.state, report.postalCode, report.country];
  const filled = parts.filter((part) => part.trim() !== "");
  return filled.join(", ");
}
