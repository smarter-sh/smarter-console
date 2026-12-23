/**
 * DecisionDialog React Component
 *
 * The dialog in which an approver allows or denies a tool call: it shows what runs if the call is allowed (the tool,
 * its resource and its exact arguments), takes an optional note, which the LLM reads with the decision, and sends
 * the decision. It stays open with the server's message if the backend refuses it, e.g. a request that expired
 * meanwhile.
 *
 * Props:
 * - approval (ToolCallApprovalItem): The request.
 * - decision ("approve" | "deny"): What the approver chose.
 * - sending (boolean): Whether the decision is on its way.
 * - error (string | null): The server's message, if it refused the decision.
 * - onSend (function): Sends the decision, with the note.
 * - onCancel (function): Closes the dialog without deciding.
 */
import { CodeBlock, gettext, highlightJson, interpolate, Modal, prettyJson } from "@smarter/common";
import { useId, useState } from "react";

import type { ToolCallApprovalDecisionRequest, ToolCallApprovalItem } from "../contract.gen";
import { MAXIMUM_REASON_LENGTH } from "../lib/api";

export interface DecisionDialogProps {
  approval: ToolCallApprovalItem;
  decision: ToolCallApprovalDecisionRequest["decision"];
  sending: boolean;
  error: string | null;
  onSend: (reason: string) => void;
  onCancel: () => void;
}

export function DecisionDialog({ approval, decision, sending, error, onSend, onCancel }: DecisionDialogProps) {
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const allows = decision === "approve";
  let title = interpolate(gettext("Deny %(tool)s?"), { tool: approval.tool });
  if (allows) {
    title = interpolate(gettext("Allow %(tool)s?"), { tool: approval.tool });
  }
  const send = () => {
    if (!sending) onSend(reason);
  };
  return (
    <Modal show title={title} onOk={send} onCancel={onCancel} size="lg">
      {allows ? (
        <p>{gettext("The call runs once, with exactly these arguments, and the chat goes on with its result.")}</p>
      ) : (
        <p>{gettext("The call doesn't run. The LLM is told that it was denied, and why, if you say.")}</p>
      )}
      <CodeBlock lines={highlightJson(prettyJson(approval.arguments))} label={gettext("The call's arguments")} />
      <label htmlFor={reasonId} className="form-label mt-4">
        {gettext("A note for the LLM (optional)")}
      </label>
      <textarea
        id={reasonId}
        className="form-control"
        rows={3}
        maxLength={MAXIMUM_REASON_LENGTH}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      {sending && <p className="text-muted mt-3 mb-0">{gettext("Sending your decision…")}</p>}
      {error && (
        <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
          {error}
        </div>
      )}
    </Modal>
  );
}
