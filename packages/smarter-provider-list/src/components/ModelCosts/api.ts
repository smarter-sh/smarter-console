/**
 * The Model costs reports api: smarter.apps.backoffice.provider.api.web.reports.model_costs in the Smarter backend. Its answers
 * are the contract's types (src/contract.gen.ts).
 *
 * - GET /api/web/provider/reports/model-costs/: what each model of every Provider cost, the costliest first, with the
 *   query string's granularity (day, week or month), start and end (YYYY-MM-DD). By default, it covers the last 30
 *   days, 12 weeks or 12 months, up to today.
 * - GET /api/web/provider/reports/model-costs/model/: one model's price, its usage over the range, and who used it,
 *   with provider (its id) and model (its name) too.
 */
import type { SessionContext } from "@smarter/common";
import { fetchReport, withQuery, type RangeQuery } from "@smarter/common/reports";

import type { ModelCostDetailReport, ModelCostsReport } from "../../contract.gen";

/** The url of the Model costs report, under which a model's is. */
export const MODEL_COSTS_URL = "/api/web/provider/reports/model-costs/";

/** The url of a model's report. */
export const MODEL_COST_DETAIL_URL = `${MODEL_COSTS_URL}model/`;

/** The first key of every Model costs query. */
export const MODEL_COSTS_QUERY_KEY = "smarter-model-costs";

/** The first key of every query of one model. */
export const MODEL_COST_DETAIL_QUERY_KEY = "smarter-model-cost-detail";

/** A model: its Provider's id, and its name, as its calls were charged. */
export interface ModelKey {
  providerId: number;
  model: string;
}

/** A range's parameters. The default granularity is left out. */
function rangeParams(query: RangeQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.granularity && query.granularity !== "day") params.set("granularity", query.granularity);
  if (query.start) params.set("start", query.start);
  if (query.end) params.set("end", query.end);
  return params;
}

/** The url of the Model costs report over a range. */
export function modelCostsUrl(query: RangeQuery): string {
  return withQuery(MODEL_COSTS_URL, rangeParams(query));
}

/** The url of a model's report over a range. */
export function modelCostDetailUrl({ providerId, model }: ModelKey, query: RangeQuery): string {
  const params = rangeParams(query);
  params.set("provider", String(providerId));
  params.set("model", model);
  return withQuery(MODEL_COST_DETAIL_URL, params);
}

/** Fetches the Model costs report. See fetchReport. */
export function fetchModelCosts(
  sessionContext: SessionContext,
  query: RangeQuery,
  signal?: AbortSignal,
): Promise<ModelCostsReport> {
  return fetchReport(sessionContext, modelCostsUrl(query), signal);
}

/** Fetches a model's report. See fetchReport. */
export function fetchModelCostDetail(
  sessionContext: SessionContext,
  model: ModelKey,
  query: RangeQuery,
  signal?: AbortSignal,
): Promise<ModelCostDetailReport> {
  return fetchReport(sessionContext, modelCostDetailUrl(model, query), signal);
}
