/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them to answer its
 * requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { ToolCallApprovalPage } from "../contract.gen";
import { APPROVALS_API_URL, LIST_URL } from "../lib/api";

import { makePage } from "./fixtures";

/** The url of every request's decision. */
export const DECIDE_URL = `${APPROVALS_API_URL}decide/:approvalId/`;

/** The list api: the page. */
export function listHandlers(page: ToolCallApprovalPage = makePage()) {
  return [http.post(LIST_URL, () => HttpResponse.json(page))];
}

/** The list api fails. */
export const listErrorHandlers = [
  http.post(LIST_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
];

/** The decide api: it queues the decision, and answers 202 with the request, which still waits. */
export function decideHandlers(page: ToolCallApprovalPage = makePage()) {
  return [
    http.post(DECIDE_URL, ({ params }) => {
      const approvalId = Number(params.approvalId);
      const approval = page.objects.find((item) => item.id === approvalId);
      if (!approval) return HttpResponse.json({ error: "Not found." }, { status: 404 });
      return HttpResponse.json({ approval }, { status: 202 });
    }),
  ];
}

/** The decide api refuses: the request expired meanwhile. */
export const decideConflictHandlers = [
  http.post(DECIDE_URL, () => HttpResponse.json({ error: "The request no longer waits." }, { status: 409 })),
];

/** Both apis, answered. */
export function handlers(page: ToolCallApprovalPage = makePage()) {
  return [...listHandlers(page), ...decideHandlers(page)];
}
