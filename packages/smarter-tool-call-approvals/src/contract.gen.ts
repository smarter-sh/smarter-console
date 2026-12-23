/**
 * The tool call approvals api contract: generated from contract/tool-call-approvals.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * This interface was referenced by `SmarterToolCallApprovalsApiContract`'s JSON-Schema
 * via the `definition` "JsonValue".
 */
export type JsonValue = unknown;

/**
 * The requests and responses of the web console's Approvals page. Generated from smarter.apps.backoffice.llmtool.approvals.contract; do not edit.
 */
export interface SmarterToolCallApprovalsApiContract {
  [k: string]: unknown;
}
/**
 * An approver's decision, the body of a request to the decide endpoint.
 *
 * This interface was referenced by `SmarterToolCallApprovalsApiContract`'s JSON-Schema
 * via the `definition` "ToolCallApprovalDecisionRequest".
 */
export interface ToolCallApprovalDecisionRequest {
  decision: "approve" | "deny";
  /**
   * A note for the LLM, which it reads with the decision.
   */
  reason: string;
}
/**
 * The answer to a decision: the request, which a worker decides and whose prompt it then finishes.
 *
 * This interface was referenced by `SmarterToolCallApprovalsApiContract`'s JSON-Schema
 * via the `definition` "ToolCallApprovalDecisionResponse".
 */
export interface ToolCallApprovalDecisionResponse {
  approval: ToolCallApprovalItem;
}
/**
 * A request for approval of a tool call, as the Approvals page shows it.
 *
 * This interface was referenced by `SmarterToolCallApprovalsApiContract`'s JSON-Schema
 * via the `definition` "ToolCallApprovalItem".
 */
export interface ToolCallApprovalItem {
  /**
   * The exact arguments that run if the call is allowed.
   */
  arguments: {
    [k: string]: unknown;
  };
  /**
   * Whether the signed-in user may allow or deny it now.
   */
  canDecide: boolean;
  createdAt: string;
  decidedAt: string | null;
  /**
   * The username of whoever decided, or null.
   */
  decidedBy: string | null;
  expiresAt: string;
  id: number;
  /**
   * The name of the LLMClient whose chat called the tool.
   */
  llmclient: string;
  /**
   * The approver's note, or why the request ended, e.g. expired.
   */
  reason: string;
  /**
   * The username of the signed-in user who was chatting, or null for a visitor.
   */
  requestedBy: string | null;
  /**
   * The name of the resource that offers the tool, or empty.
   */
  resource: string;
  status: "pending" | "approved" | "denied" | "expired" | "failed";
  /**
   * The tool's name, as people know it.
   */
  tool: string;
}
/**
 * The requests that the signed-in user may decide, or decided, newest first.
 *
 * This interface was referenced by `SmarterToolCallApprovalsApiContract`'s JSON-Schema
 * via the `definition` "ToolCallApprovalPage".
 */
export interface ToolCallApprovalPage {
  objects: ToolCallApprovalItem[];
}
