/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them
 * to answer its requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { LLMHostsReport } from "../contract.gen";
import { LLMHOSTS_REPORT_URL } from "../lib/api";
import type { LLMHost } from "../lib/Types";

import { ACTIONS_URL as BASE, API_URL, makeLLMHostsReport, makeObject, ownedObjects, sharedObjects } from "./fixtures";

/** The list api: the owned and shared objects. */
export function listHandlers(owned: LLMHost[] = ownedObjects, shared: LLMHost[] = sharedObjects) {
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

/** The LLMHosts report api: the report, whatever the range. */
export function reportHandlers(report: LLMHostsReport = makeLLMHostsReport()) {
  return [http.get(LLMHOSTS_REPORT_URL, () => HttpResponse.json(report))];
}

/** The LLMHosts report api refuses the range. */
export const reportErrorHandlers = [
  http.get(LLMHOSTS_REPORT_URL, () => HttpResponse.json({ error: "start must not be after end." }, { status: 400 })),
];
