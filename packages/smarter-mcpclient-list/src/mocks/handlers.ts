/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them
 * to answer its requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { MCPClient, MCPToolPin } from "../lib/Types";

import { ACTIONS_URL as BASE, API_URL, makeObject, makePins, ownedObjects, pins, sharedObjects } from "./fixtures";

/** The list api: the owned and shared objects. */
export function listHandlers(owned: MCPClient[] = ownedObjects, shared: MCPClient[] = sharedObjects) {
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

/** The pins api of every MCPClient, whose decisions succeed. */
export function pinsHandlers(list: MCPToolPin[] = pins) {
  return [
    http.get("/api/v1/mcpclients/:hashedId/pins/", () => HttpResponse.json(makePins(list))),
    http.post("/api/v1/mcpclients/:hashedId/pins/:pinId/:decision/", ({ params }) => {
      const pin = list.find((each) => each.id === Number(params.pinId));
      const state = params.decision === "approve" ? "approved" : "rejected";
      return HttpResponse.json({ data: { ...pin, state, decidedBy: "admin" }, message: "Decided." });
    }),
  ];
}

/** The pins api fails, and so does a decision. */
export const pinsErrorHandlers = [
  http.get("/api/v1/mcpclients/:hashedId/pins/", () =>
    HttpResponse.json({ detail: "MCPClient not found." }, { status: 404 }),
  ),
];

/** A decision fails: the user doesn't own the MCPClient. */
export const decisionErrorHandlers = [
  http.post("/api/v1/mcpclients/:hashedId/pins/:pinId/:decision/", () =>
    HttpResponse.json({ detail: "Not found." }, { status: 404 }),
  ),
];
