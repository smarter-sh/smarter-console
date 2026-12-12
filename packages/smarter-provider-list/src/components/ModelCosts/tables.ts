/**
 * The tables of the Model costs reports, built from the api's answers with @smarter/common/reports' cells, so that they
 * foot, print and download as every other report's do.
 *
 * - Every model has its calls that had no price (unpricedTable), its usage (modelsTable), and the range's usage by
 *   period (../Reports/reports' periodTable).
 * - One model has its usage by period, and by account, user and source: a Provider's own breakdowns.
 *
 * A model whose calls all lacked a price has no cost, which is blank, not $0: nobody knows what it cost.
 */
import { currentLanguage, gettext, interpolate } from "@smarter/common";
import {
  blankCell,
  breakdownTable,
  costCell,
  integerCell,
  percentCell,
  totalsRow,
  UNATTRIBUTED,
  unattributedName,
  whenCell,
  type ReportCell,
  type ReportTable,
} from "@smarter/common/reports";

import type { ModelCostDetailReport, ModelCostRow, ModelCostsReport, ModelPrice } from "../../contract.gen";
import { accountRows, NO_CALLS, sourceRows, USAGE, userRows } from "../Reports/reports";

import type { ModelKey } from "./api";

/** A price per million tokens, in USD, e.g. "$0.075": prices are often fractions of a cent. */
export function formatPrice(price: number): string {
  const formatter = new Intl.NumberFormat(currentLanguage(), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
  return formatter.format(price);
}

/** A price as a cell, or a dash if there is none. Prices aren't added up. */
function priceCell(price: number | null): ReportCell {
  if (price === null) return { text: "—", csv: "" };
  return { text: formatPrice(price), csv: price };
}

/** What identifies a row's model, or null for one that has no report of its own: an unnamed or unattributed one. */
export function modelKey(row: Pick<ModelCostRow, "providerId" | "model">): ModelKey | null {
  if (row.providerId === null || !row.model || row.model === UNATTRIBUTED) return null;
  return { providerId: row.providerId, model: row.model };
}

/** The name of a row's model, which opens its report if it has one. */
function modelCell(row: ModelCostRow, onSelect?: (model: ModelKey) => void): ReportCell {
  const key = modelKey(row);
  const name = unattributedName(row.model, gettext("(no model)"));
  if (!key || !onSelect) return { text: name, csv: name };
  return { text: name, csv: name, onSelect: () => onSelect(key) };
}

/** The name of a row's Provider, blank for the unattributed calls. */
function providerCell(row: ModelCostRow): ReportCell {
  if (row.providerName) return { text: row.providerName, csv: row.providerName };
  if (row.model === UNATTRIBUTED) return blankCell();
  const deleted = gettext("(deleted Provider)");
  return { text: deleted, csv: deleted };
}

/** What a row cost, or a dash if none of its calls had a price. */
function rowCostCell(row: ModelCostRow): ReportCell {
  if (row.cost === 0 && row.unpricedRequests > 0 && row.unpricedRequests === row.requests) {
    return { text: "—", csv: "", format: "cost" };
  }
  return costCell(row.cost);
}

/** A row's share of the range's cost. */
function shareOf(row: ModelCostRow, total: number): number | null {
  if (total === 0) return null;
  return row.cost / total;
}

/** The models whose calls had no price, or that have none for their next call. */
export function unpricedRows(report: ModelCostsReport): ModelCostRow[] {
  return report.models.filter((row) => row.unpricedRequests > 0 || (!row.isPriced && modelKey(row) !== null));
}

/** Whether a row's model has a price for its next call. */
function pricedCell(row: ModelCostRow): ReportCell {
  if (modelKey(row) === null) return { text: "—", csv: "" };
  if (row.isPriced) return { text: gettext("Yes"), csv: "yes" };
  return { text: gettext("No"), csv: "no" };
}

/** The models whose calls had no price, the most calls first. */
export function unpricedTable(report: ModelCostsReport, onSelect?: (model: ModelKey) => void): ReportTable {
  const rows = unpricedRows(report);
  rows.sort((a, b) => b.unpricedRequests - a.unpricedRequests);
  return {
    title: gettext("Unpriced models"),
    csvName: "unpriced-models",
    columns: [
      { header: gettext("Model"), csvHeader: "model" },
      { header: gettext("Provider"), csvHeader: "provider" },
      { header: gettext("Unpriced calls"), csvHeader: "unpriced_calls", numeric: true },
      { header: gettext("Calls"), csvHeader: "calls", numeric: true },
      { header: gettext("Tokens"), csvHeader: "total_tokens", numeric: true },
      { header: gettext("Priced now"), csvHeader: "is_priced" },
    ],
    rows: rows.map((row) => [
      modelCell(row, onSelect),
      providerCell(row),
      integerCell(row.unpricedRequests),
      integerCell(row.requests),
      integerCell(row.totalTokens),
      pricedCell(row),
    ]),
    totals: null,
    empty: gettext("Every model has a price."),
  };
}

/** The models, the costliest first. With onSelect, each name opens the model's report. */
export function modelsTable(report: ModelCostsReport, onSelect?: (model: ModelKey) => void): ReportTable {
  const { totals } = report;
  return {
    title: gettext("Cost by model"),
    csvName: "cost-by-model",
    columns: [
      { header: gettext("Model"), csvHeader: "model" },
      { header: gettext("Provider"), csvHeader: "provider" },
      { header: gettext("Calls"), csvHeader: "calls", numeric: true },
      { header: gettext("Prompt tokens"), csvHeader: "prompt_tokens", numeric: true },
      { header: gettext("Completion tokens"), csvHeader: "completion_tokens", numeric: true },
      { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
      { header: gettext("Share of cost"), csvHeader: "cost_share", numeric: true, summable: false },
      { header: gettext("Per million tokens"), csvHeader: "cost_per_million", numeric: true, summable: false },
      { header: gettext("Unpriced calls"), csvHeader: "unpriced_calls", numeric: true },
      { header: gettext("Last call"), csvHeader: "last_called_at" },
    ],
    rows: report.models.map((row) => [
      modelCell(row, onSelect),
      providerCell(row),
      integerCell(row.requests),
      integerCell(row.promptTokens),
      integerCell(row.completionTokens),
      rowCostCell(row),
      percentCell(shareOf(row, totals.cost)),
      priceCell(row.costPerMillion),
      integerCell(row.unpricedRequests),
      whenCell(row.lastCalledAt),
    ]),
    totals: totalsRow([
      blankCell(),
      integerCell(totals.requests),
      integerCell(totals.promptTokens),
      integerCell(totals.completionTokens),
      costCell(totals.cost),
      blankCell(),
      blankCell(),
      integerCell(totals.unpricedRequests),
      blankCell(),
    ]),
    empty: NO_CALLS,
  };
}

/** Who set a price, named. */
export function priceSourceName(source: ModelPrice["source"]): string {
  const names: Record<ModelPrice["source"], string> = {
    catalog: gettext("Smarter's price catalog"),
    llm: gettext("The Smarter LLM Price Checker"),
    human: gettext("A person"),
  };
  return names[source];
}

/** What the provider charges for input and output tokens, or null if it isn't known. */
export function providerPrices(price: ModelPrice): string | null {
  if (price.inputPrice === null || price.outputPrice === null) return null;
  return interpolate(gettext("%(input)s input, %(output)s output"), {
    input: formatPrice(price.inputPrice),
    output: formatPrice(price.outputPrice),
  });
}

/**
 * A model's breakdowns, each the costliest first: by account for a superuser, by user for those who see other users'
 * calls, and by source for everyone. Its usage by period is ../Reports/reports' periodTable.
 */
export function modelDetailTables(report: ModelCostDetailReport): ReportTable[] {
  const { totals } = report;
  const tables: ReportTable[] = [];
  if (report.scope === "all") {
    const title = gettext("Usage by account");
    tables.push(
      breakdownTable(title, "usage-by-account", gettext("Account"), accountRows(report), totals, USAGE, NO_CALLS),
    );
  }
  if (report.scope !== "own") {
    const title = gettext("Usage by user");
    tables.push(breakdownTable(title, "usage-by-user", gettext("User"), userRows(report), totals, USAGE, NO_CALLS));
  }
  const title = gettext("Usage by source");
  const sources = sourceRows(report);
  tables.push(breakdownTable(title, "usage-by-source", gettext("Source"), sources, totals, USAGE, NO_CALLS));
  return tables;
}
