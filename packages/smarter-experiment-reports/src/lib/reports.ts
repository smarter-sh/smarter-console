/**
 * The table of an A/B test report, as @smarter/common/reports draws it: one row per variant, the control's first. A
 * split test's columns are its sessions and their votes, a side-by-side test's its pairs and their picks.
 */
import { gettext } from "@smarter/common";
import {
  integerCell,
  nameCell,
  percentCell,
  type ReportCell,
  type ReportColumn,
  type ReportTable,
} from "@smarter/common/reports";

import type { ExperimentReport, ExperimentVariantRow } from "../contract.gen";

import { changesText, formatPValue, variantName, verdictName } from "./labels";

/** A p-value as a cell, or a dash for the control and a variant with too few votes. */
function pValueCell(pValue: number | null | undefined): ReportCell {
  if (pValue === null || pValue === undefined) return { text: "—", csv: "" };
  return { text: formatPValue(pValue), csv: pValue };
}

/** A split test's score, from -1 to 1, with its sign, or a dash without votes. */
function scoreCell(score: number | null | undefined): ReportCell {
  if (score === null || score === undefined) return { text: "—", csv: "" };
  const sign = score > 0 ? "+" : "";
  return { text: `${sign}${score.toFixed(2)}`, csv: score };
}

/** The columns that every test has before its own: the variant and its changes. */
function leadingColumns(): ReportColumn[] {
  return [
    { header: gettext("Variant"), csvHeader: "variant" },
    { header: gettext("Changes"), csvHeader: "changes", wraps: true },
  ];
}

/** The columns that every test has after its own: the p-value and the verdict. */
function trailingColumns(): ReportColumn[] {
  return [
    { header: gettext("p-value"), csvHeader: "p_value", numeric: true, summable: false },
    { header: gettext("Verdict"), csvHeader: "verdict" },
  ];
}

/** The cells that every row has before its test's own. */
function leadingCells(row: ExperimentVariantRow): ReportCell[] {
  return [nameCell(variantName(row.variant)), nameCell(changesText(row.changes))];
}

/** The cells that every row has after its test's own. */
function trailingCells(row: ExperimentVariantRow): ReportCell[] {
  return [pValueCell(row.pValue), nameCell(verdictName(row.verdict))];
}

/**
 * A split test's table: each variant's share, sessions, votes and like rate, and its score: the likes less the
 * dislikes, over every vote. A vote of no opinion weighs as much as the others, and counts 0.
 */
function splitTable(report: ExperimentReport): ReportTable {
  const columns: ReportColumn[] = [
    ...leadingColumns(),
    { header: gettext("Weight"), csvHeader: "weight", numeric: true, summable: false },
    { header: gettext("Sessions"), csvHeader: "sessions", numeric: true },
    { header: gettext("Likes"), csvHeader: "likes", numeric: true },
    { header: gettext("Dislikes"), csvHeader: "dislikes", numeric: true },
    { header: gettext("No opinion"), csvHeader: "neutrals", numeric: true },
    { header: gettext("Like rate"), csvHeader: "like_rate", numeric: true, summable: false },
    { header: gettext("Score"), csvHeader: "score", numeric: true, summable: false },
    ...trailingColumns(),
  ];
  const rows = report.variants.map((row) => {
    const weight: ReportCell =
      row.weight === null || row.weight === undefined ? nameCell("—") : integerCell(row.weight);
    return [
      ...leadingCells(row),
      weight,
      integerCell(row.sessions),
      integerCell(row.likes),
      integerCell(row.dislikes),
      integerCell(row.neutrals),
      percentCell(row.likeRate ?? null),
      scoreCell(row.score),
      ...trailingCells(row),
    ];
  });
  return {
    title: gettext("Variants"),
    csvName: "variants",
    columns,
    rows,
    totals: null,
    empty: gettext("No sessions yet."),
  };
}

/**
 * A side-by-side test's table: each variant's pairs, and what the person picked. Both, neither and no opinion are ties,
 * each half a pick for either answer.
 */
function sideBySideTable(report: ExperimentReport): ReportTable {
  const columns: ReportColumn[] = [
    ...leadingColumns(),
    { header: gettext("Pairs"), csvHeader: "pairs", numeric: true, summable: false },
    { header: gettext("Picked the variant"), csvHeader: "preferred", numeric: true, summable: false },
    { header: gettext("Picked the control"), csvHeader: "control_preferred", numeric: true, summable: false },
    { header: gettext("Both"), csvHeader: "both", numeric: true, summable: false },
    { header: gettext("Neither"), csvHeader: "neither", numeric: true, summable: false },
    { header: gettext("No opinion"), csvHeader: "no_opinion", numeric: true, summable: false },
    { header: gettext("Waiting"), csvHeader: "waiting", numeric: true, summable: false },
    ...trailingColumns(),
  ];
  const rows: ReportCell[][] = [];
  for (const row of report.variants) {
    // the control's row adds up every pair, so its "picked the variant" is every variant's, which is meaningless.
    const isControl = row.verdict === "control";
    rows.push([
      ...leadingCells(row),
      integerCell(row.pairs),
      isControl ? nameCell("—") : integerCell(row.preferred),
      isControl ? integerCell(row.preferred) : integerCell(row.controlPreferred),
      integerCell(row.both),
      integerCell(row.neither),
      integerCell(row.noOpinion),
      integerCell(row.waiting),
      ...trailingCells(row),
    ]);
  }
  return {
    title: gettext("Variants"),
    csvName: "variants",
    columns,
    rows,
    totals: null,
    empty: gettext("No pairs yet."),
  };
}

/** The report's table, by its mode, or none for an LLMClient that never ran an experiment. */
export function variantTables(report: ExperimentReport): ReportTable[] {
  if (!report.mode) return [];
  if (report.mode === "sideBySide") return [sideBySideTable(report)];
  return [splitTable(report)];
}
