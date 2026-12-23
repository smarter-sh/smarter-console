/**
 * Example data for this package's stories and tests: what the Django api returns. See
 * smarter.apps.backoffice.llmtool.approvals.contract; src/contract.test.ts checks that they match it.
 *
 * The example is the docs' running one: a weather MCPClient whose get_weather_alerts tool waits for an approver.
 */
import type { SessionContext } from "@smarter/common";

import type { ToolCallApprovalItem, ToolCallApprovalPage } from "../contract.gen";
import { APPROVALS_API_URL } from "../lib/api";

export const sessionContext: SessionContext = {
  ApiUrl: APPROVALS_API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/tool-call-approvals",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

/** A request that waits for the signed-in user, who may decide it. */
export function makeApproval(overrides: Partial<ToolCallApprovalItem> = {}): ToolCallApprovalItem {
  return {
    id: 1,
    llmclient: "stackademy_weather",
    tool: "get_weather_alerts",
    resource: "weather",
    arguments: { city: "Vancouver", days: 3 },
    requestedBy: "student_1",
    status: "pending",
    createdAt: "2026-12-22T18:04:00Z",
    expiresAt: "2026-12-23T18:04:00Z",
    decidedBy: null,
    decidedAt: null,
    reason: "",
    canDecide: true,
    ...overrides,
  };
}

/** A request that an approver allowed. */
export const allowedApproval = makeApproval({
  id: 2,
  status: "approved",
  arguments: { city: "Toronto", days: 1 },
  requestedBy: null,
  createdAt: "2026-12-21T09:30:00Z",
  expiresAt: "2026-12-22T09:30:00Z",
  decidedBy: "admin",
  decidedAt: "2026-12-21T09:41:00Z",
  reason: "Fine for a forecast.",
  canDecide: false,
});

/** A request that nobody decided in time. */
export const expiredApproval = makeApproval({
  id: 3,
  status: "expired",
  createdAt: "2026-12-19T12:00:00Z",
  expiresAt: "2026-12-20T12:00:00Z",
  reason: "The request expired.",
  canDecide: false,
});

/** The page: one request that waits, one allowed, one expired, newest first. */
export function makePage(
  objects: ToolCallApprovalItem[] = [makeApproval(), allowedApproval, expiredApproval],
): ToolCallApprovalPage {
  return { objects };
}
