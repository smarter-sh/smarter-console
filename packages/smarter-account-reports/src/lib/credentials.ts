/**
 * The table and names of the Credentials report, built from the api's answer with @smarter/common/reports' cells, so
 * that it prints and downloads as every other report's does. The api never sends a credential's value, nor any part of
 * it.
 */
import { gettext, interpolate, ngettext } from "@smarter/common";
import {
  blankCell,
  dayCell,
  integerCell,
  nameCell,
  totalsRow,
  type ReportCell,
  type ReportTable,
} from "@smarter/common/reports";

import type { CredentialRow, CredentialsReport, CredentialTotals } from "../contract.gen";

/** A credential's status. */
export type CredentialStatus = CredentialRow["status"];

/** The credentials that are shown: all of them, or those of one status. */
export type CredentialFilter = CredentialStatus | "all";

/** The statuses, named, those that need attention first. */
export function credentialStatusNames(): Record<CredentialStatus, string> {
  return {
    expired: gettext("Expired"),
    expiring: gettext("Expiring"),
    inactive: gettext("Off"),
    never_used: gettext("Never used"),
    idle: gettext("Idle"),
    ok: gettext("OK"),
  };
}

/** How many credentials have a status. */
export function statusCount(totals: CredentialTotals, status: CredentialStatus): number {
  if (status === "never_used") return totals.neverUsed;
  return totals[status];
}

/** A credential's kind, named. */
export function credentialKindName(kind: CredentialRow["kind"]): string {
  if (kind === "secret") return gettext("Secret");
  return gettext("API key");
}

/** A credential's owner, marked if they may not sign in, which opens their detail with onSelectUser. */
function ownerCell(row: CredentialRow, onSelectUser?: (userProfileId: number) => void): ReportCell {
  const text = row.ownerIsActive
    ? row.username
    : interpolate(gettext("%(username)s (inactive)"), { username: row.username });
  return { text, csv: row.username, onSelect: onSelectUser ? () => onSelectUser(row.userProfileId) : undefined };
}

/** How many resources use a Secret, or a dash for an API key, which none does. */
function usedByCell(row: CredentialRow): ReportCell {
  if (row.usedBy === null) return { text: "—", csv: "" };
  return integerCell(row.usedBy);
}

/** The credentials of a status, or all of them, those that need attention first. */
export function credentialsTable(
  report: CredentialsReport,
  filter: CredentialFilter = "all",
  onSelectUser?: (userProfileId: number) => void,
): ReportTable {
  const statusNames = credentialStatusNames();
  const rows = report.credentials.filter((row) => filter === "all" || row.status === filter);
  const count = rows.length;
  const countText = interpolate(ngettext("%(count)s credential", "%(count)s credentials", count), { count });
  return {
    title: gettext("Credentials"),
    csvName: filter === "all" ? "credentials" : `credentials-${filter}`,
    columns: [
      { header: gettext("Name"), csvHeader: "name" },
      { header: gettext("Kind"), csvHeader: "kind" },
      { header: gettext("Status"), csvHeader: "status" },
      { header: gettext("Owner"), csvHeader: "username" },
      { header: gettext("Account"), csvHeader: "account" },
      { header: gettext("Last used"), csvHeader: "last_used_at" },
      { header: gettext("Expires"), csvHeader: "expires_at" },
      { header: gettext("Used by resources"), csvHeader: "used_by", numeric: true, summable: false },
      { header: gettext("Created"), csvHeader: "created_at" },
    ],
    rows: rows.map((row) => [
      nameCell(row.name),
      { text: credentialKindName(row.kind), csv: row.kind },
      { text: statusNames[row.status], csv: row.status },
      ownerCell(row, onSelectUser),
      nameCell(row.companyName),
      dayCell(row.lastUsedAt, gettext("Never")),
      dayCell(row.expiresAt, gettext("Never")),
      usedByCell(row),
      dayCell(row.createdAt),
    ]),
    totals: totalsRow([{ text: countText, csv: count }, ...Array.from({ length: 7 }, blankCell)]),
    empty: gettext("No credentials."),
  };
}
