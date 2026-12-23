/**
 * The Approvals page's api: smarter.apps.backoffice.llmtool.api.web.approvals in the Smarter backend. Its answers
 * are the contract's types (src/contract.gen.ts). Both endpoints are POSTs, with the session's cookie and CSRF token.
 *
 * - POST /api/web/llmtool/approvals/listview/: the requests of which the signed-in user is an approver, newest
 *   first (a ToolCallApprovalPage).
 * - POST /api/web/llmtool/approvals/decide/<id>/: an approver's decision (a ToolCallApprovalDecisionRequest). The
 *   backend queues it and answers 202 with the request as it was, still pending: a worker decides it, then finishes
 *   the prompt that waited. It answers 404 to someone who isn't one of the request's approvers, and 409 for a
 *   request that no longer waits.
 */
import { fetchDjangoUrl, jsonAnswer, type SessionContext } from "@smarter/common";

import type {
  ToolCallApprovalDecisionRequest,
  ToolCallApprovalDecisionResponse,
  ToolCallApprovalPage,
} from "../contract.gen";

/** The api's url, under which listview/ and decide/<id>/ are. */
export const APPROVALS_API_URL = "/api/web/llmtool/approvals/";

/** The first key of the list's query. */
export const APPROVALS_QUERY_KEY = "smarter-tool-call-approvals";

/** The longest note that an approver may give with a decision: the backend's MAXIMUM_REASON_LENGTH. */
export const MAXIMUM_REASON_LENGTH = 1000;

/** The url of the list. */
export const LIST_URL = `${APPROVALS_API_URL}listview/`;

/** The url of a request's decision. */
export function decideUrl(approvalId: number): string {
  return `${APPROVALS_API_URL}decide/${approvalId}/`;
}

/**
 * Fetches the requests that the signed-in user may decide, or decided.
 *
 * @param sessionContext - The session, whose cookie and CSRF token the request sends.
 * @param signal - Aborts the request.
 * @returns The page of requests.
 * @throws Error with the server's message if the request fails.
 */
export async function fetchApprovals(
  sessionContext: SessionContext,
  signal?: AbortSignal,
): Promise<ToolCallApprovalPage> {
  const response = await fetchDjangoUrl(sessionContext, LIST_URL, "{}", signal);
  const page = await jsonAnswer<ToolCallApprovalPage>(response);
  return page;
}

/**
 * Sends an approver's decision about a request.
 *
 * @param sessionContext - The session, whose cookie and CSRF token the request sends.
 * @param approvalId - The request's id.
 * @param decision - The decision, and the approver's note for the LLM.
 * @returns The request, as it was when the decision was queued.
 * @throws Error with the server's message if the backend refuses it, e.g. a request that no longer waits.
 */
export async function decideApproval(
  sessionContext: SessionContext,
  approvalId: number,
  decision: ToolCallApprovalDecisionRequest,
): Promise<ToolCallApprovalDecisionResponse> {
  const body = JSON.stringify(decision);
  const response = await fetchDjangoUrl(sessionContext, decideUrl(approvalId), body);
  const answer = await jsonAnswer<ToolCallApprovalDecisionResponse>(response);
  return answer;
}
