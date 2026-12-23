/**
 * ApprovalsTable React Component
 *
 * The requests for approval of a tool call, newest first, one row each: when it was asked, the LLMClient whose chat
 * called the tool, the tool and the resource that offers it, who was chatting, its arguments, and its status. A
 * request that waits shows when it expires, and, to an approver who may decide it, Allow and Deny buttons. A request
 * that was decided shows who decided, when, and the note that they gave, or why it ended.
 *
 * Props:
 * - approvals (ToolCallApprovalItem[]): The requests.
 * - sent (Set<number>): The ids of the requests whose decision this page has sent, which a worker hasn't carried
 *   out yet: they show that, rather than the buttons.
 * - onDecide (function): Opens the decision dialog for a request.
 */
import { gettext, interpolate } from "@smarter/common";
import { formatWhen } from "@smarter/common/reports";

import type { ToolCallApprovalDecisionRequest, ToolCallApprovalItem } from "../contract.gen";
import { statusBadgeClass, statusLabel } from "../lib/status";

export interface ApprovalsTableProps {
  approvals: ToolCallApprovalItem[];
  sent: Set<number>;
  onDecide: (approval: ToolCallApprovalItem, decision: ToolCallApprovalDecisionRequest["decision"]) => void;
}

/** What the row says about how the request ended, or when it expires. */
function Outcome({ approval }: { approval: ToolCallApprovalItem }) {
  if (approval.status === "pending") {
    const expires = interpolate(gettext("Expires %(when)s"), { when: formatWhen(approval.expiresAt) });
    return <span className="text-muted">{expires}</span>;
  }
  let decided = "";
  if (approval.decidedBy && approval.decidedAt) {
    decided = interpolate(gettext("By %(user)s, %(when)s"), {
      user: approval.decidedBy,
      when: formatWhen(approval.decidedAt),
    });
  }
  return (
    <>
      {decided && <div className="text-muted">{decided}</div>}
      {approval.reason && <div>{approval.reason}</div>}
    </>
  );
}

/** The row's buttons: Allow and Deny, for a request that the user may decide, unless they just decided it. */
function Actions({
  approval,
  sent,
  onDecide,
}: { approval: ToolCallApprovalItem } & Omit<ApprovalsTableProps, "approvals">) {
  if (sent.has(approval.id)) {
    return <span className="text-muted">{gettext("Decision sent")}</span>;
  }
  if (!approval.canDecide) return null;
  return (
    <div className="d-flex gap-2">
      <button type="button" className="btn btn-sm btn-success" onClick={() => onDecide(approval, "approve")}>
        {gettext("Allow")}
      </button>
      <button type="button" className="btn btn-sm btn-light-danger" onClick={() => onDecide(approval, "deny")}>
        {gettext("Deny")}
      </button>
    </div>
  );
}

function ApprovalRow({
  approval,
  sent,
  onDecide,
}: { approval: ToolCallApprovalItem } & Omit<ApprovalsTableProps, "approvals">) {
  // a visitor who wasn't signed in has no username.
  const requestedBy = approval.requestedBy ?? gettext("A visitor");
  const argumentsJson = JSON.stringify(approval.arguments);
  return (
    <tr>
      <th scope="row" className="fw-normal">
        {formatWhen(approval.createdAt)}
      </th>
      {/* names and usernames are single words, which would otherwise widen the table past the page. */}
      <td className="text-break">{approval.llmclient}</td>
      <td>
        <code>{approval.tool}</code>
        {approval.resource && <div className="text-muted">{approval.resource}</div>}
      </td>
      <td className="text-break">{requestedBy}</td>
      {/* wide enough that the JSON wraps between its keys, rather than a character at a time. */}
      <td style={{ minWidth: "12rem" }}>
        <code className="text-break">{argumentsJson}</code>
      </td>
      <td>
        <span className={`badge ${statusBadgeClass(approval.status)}`}>{statusLabel(approval.status)}</span>
      </td>
      <td className="text-break" style={{ minWidth: "10rem" }}>
        <Outcome approval={approval} />
      </td>
      <td className="text-nowrap">
        <Actions approval={approval} sent={sent} onDecide={onDecide} />
      </td>
    </tr>
  );
}

export function ApprovalsTable({ approvals, sent, onDecide }: ApprovalsTableProps) {
  return (
    <div className="table-responsive">
      <table className="table table-row-dashed align-middle fs-7">
        <thead>
          <tr className="text-muted fw-semibold">
            <th scope="col">{gettext("Asked")}</th>
            <th scope="col">{gettext("LLM Client")}</th>
            <th scope="col">{gettext("Tool")}</th>
            <th scope="col">{gettext("Requested by")}</th>
            <th scope="col">{gettext("Arguments")}</th>
            <th scope="col">{gettext("Status")}</th>
            <th scope="col">{gettext("Outcome")}</th>
            <th scope="col">
              <span className="visually-hidden">{gettext("Decision")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {approvals.map((approval) => (
            <ApprovalRow key={approval.id} approval={approval} sent={sent} onDecide={onDecide} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
