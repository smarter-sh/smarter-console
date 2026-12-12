/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them
 * to answer its requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import { MODEL_COST_DETAIL_URL, MODEL_COSTS_URL } from "../components/ModelCosts/api";
import type { ModelCostDetailReport, ModelCostsReport, ProviderUsageReport } from "../contract.gen";
import type { Provider } from "../lib/Types";

import {
  ACTIONS_URL as BASE,
  API_URL,
  makeModelCostDetail,
  makeModelCosts,
  makeObject,
  makeUsageReport,
  ownedObjects,
  sharedObjects,
} from "./fixtures";

/** The list api: the owned and shared objects. */
export function listHandlers(owned: Provider[] = ownedObjects, shared: Provider[] = sharedObjects) {
  return [
    http.post(`${API_URL}owned/`, () => HttpResponse.json({ objects: owned })),
    http.post(`${API_URL}shared/`, () => HttpResponse.json({ objects: shared })),
  ];
}

/** The clone, rename and delete apis, which succeed. */
export const actionHandlers = [
  http.post(`${BASE}clone/:id/:newName/`, ({ params }) =>
    HttpResponse.json(makeObject(99, { name: String(params.newName) })),
  ),
  http.post(`${BASE}rename/:id/:newName/`, ({ params }) =>
    HttpResponse.json(makeObject(1, { name: String(params.newName) })),
  ),
  http.post(`${BASE}delete/:id/`, ({ params }) => HttpResponse.json({ message: `${params.id} deleted.` })),
];

/** The list api fails. */
export const listErrorHandlers = [
  http.post(`${API_URL}:tab/`, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
];

/** The url of every Provider's usage report. */
export const USAGE_URL = "/api/web/provider/reports/usage/:providerId/";

/** The usage report api: the report, whatever the query. */
export function usageHandlers(report: ProviderUsageReport = makeUsageReport()) {
  return [http.get(USAGE_URL, () => HttpResponse.json(report))];
}

/** The usage report api refuses the query. */
export const usageErrorHandlers = [
  http.get(USAGE_URL, () => HttpResponse.json({ error: "start must not be after end." }, { status: 400 })),
];

/** The Model costs api: the report, whatever the range. */
export function modelCostsHandlers(report: ModelCostsReport = makeModelCosts()) {
  return [http.get(MODEL_COSTS_URL, () => HttpResponse.json(report))];
}

/** One model's api: the report, whatever the model and range. */
export function modelCostDetailHandlers(report: ModelCostDetailReport = makeModelCostDetail()) {
  return [http.get(MODEL_COST_DETAIL_URL, () => HttpResponse.json(report))];
}

/** The Model costs apis refuse or fail. */
export const modelCostsErrorHandlers = [
  http.get(MODEL_COSTS_URL, () => HttpResponse.json({ error: "start must not be after end." }, { status: 400 })),
  http.get(MODEL_COST_DETAIL_URL, () => HttpResponse.json({ error: "Provider 9 not found." }, { status: 404 })),
];
