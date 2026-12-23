/**
 * ToolCallApprovals React Component
 *
 * The web console's Approvals page: the tool calls that wait for an approver of an LLMClient's account, and those
 * that the signed-in user decided before. An LLMClient's manifest, or an MCPClient's requireApproval, names the
 * tools whose every call waits; the prompt stops until an approver allows or denies the call, or it expires. The
 * console renders it at /llm-tools/approvals, which the backend serves
 * (smarter.apps.backoffice.llmtool.views.approvals).
 *
 * An approver sees what they decide: the tool, its resource, the exact arguments that run if they allow it, the
 * LLMClient, and the signed-in user who was chatting. Allow or Deny opens a dialog that takes an optional note for
 * the LLM, and sends the decision. The backend queues it, and a worker carries it out and finishes the chat, so the
 * request still waits when the backend answers: its row says that the decision was sent until Refresh shows how it
 * ended.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 *
 * Usage:
 * <ToolCallApprovals sessionContext={sessionContext} />
 */
import {
  gettext,
  interpolate,
  SkeletonChart,
  useSmarterQueryClient,
  WorkbenchHelp,
  type SessionContext,
} from "@smarter/common";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { ApprovalsTable } from "./components/ApprovalsTable";
import { DecisionDialog } from "./components/DecisionDialog";
import type { ToolCallApprovalDecisionRequest, ToolCallApprovalItem } from "./contract.gen";
import { APPROVALS_QUERY_KEY, decideApproval, fetchApprovals } from "./lib/api";

export interface ToolCallApprovalsProps {
  sessionContext: SessionContext;
}

/** The page's documentation. */
export const DOCS_URL = "https://docs.smarter.sh/smarter-resources/smarter-llmclient.html#approving-tool-calls";

/** The decision that the dialog is open for. */
interface PendingDecision {
  approval: ToolCallApprovalItem;
  decision: ToolCallApprovalDecisionRequest["decision"];
}

/** A checkbox that shows only the requests that wait. */
function WaitingOnly({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  return (
    <div className="form-check mb-0">
      <input
        id={id}
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label htmlFor={id} className="form-check-label">
        {gettext("Waiting only")}
      </label>
    </div>
  );
}

/** The requests to show: all of them, or only those that wait. */
function shownApprovals(approvals: ToolCallApprovalItem[], waitingOnly: boolean): ToolCallApprovalItem[] {
  if (!waitingOnly) return approvals;
  const waiting = approvals.filter((approval) => approval.status === "pending");
  return waiting;
}

export function ToolCallApprovals({ sessionContext }: ToolCallApprovalsProps) {
  const queryClient = useSmarterQueryClient();
  const [waitingOnly, setWaitingOnly] = useState(true);
  const [pending, setPending] = useState<PendingDecision | null>(null);
  // the requests whose decision this page sent, which a worker hasn't carried out yet.
  const [sent, setSent] = useState<Set<number>>(new Set());

  const query = useQuery(
    {
      queryKey: [APPROVALS_QUERY_KEY],
      queryFn: ({ signal }) => fetchApprovals(sessionContext, signal),
    },
    queryClient,
  );

  const mutation = useMutation(
    {
      mutationFn: ({ approval, decision, reason }: PendingDecision & { reason: string }) =>
        decideApproval(sessionContext, approval.id, { decision, reason }),
      onSuccess: (_answer, { approval }) => {
        setSent((before) => new Set(before).add(approval.id));
        setPending(null);
      },
    },
    queryClient,
  );

  const openDialog = (approval: ToolCallApprovalItem, decision: ToolCallApprovalDecisionRequest["decision"]) => {
    mutation.reset();
    setPending({ approval, decision });
  };

  const refresh = () => {
    // a refreshed list shows how each decision ended, so none is "sent" any more.
    setSent(new Set());
    void query.refetch();
  };

  const approvals = shownApprovals(query.data?.objects ?? [], waitingOnly);
  let emptyMessage = gettext("You have no requests to decide.");
  if (waitingOnly) {
    emptyMessage = gettext("No tool call is waiting for you.");
  }

  return (
    <section className="mt-5 mb-5 container" id="tool-call-approvals">
      <WorkbenchHelp
        title={gettext("Approvals")}
        icon="ki-shield-tick"
        docsUrl={DOCS_URL}
        helpText={gettext(
          "Some tool calls wait for an approver before they run, as an LLMClient's manifest says. Here you see " +
            "the calls that you may allow or deny, with the exact arguments that run if you allow them.",
        )}
      />
      <div className="d-flex flex-wrap gap-3 align-items-center mb-4">
        <WaitingOnly checked={waitingOnly} onChange={setWaitingOnly} />
        <button type="button" className="btn btn-sm btn-light border" onClick={refresh}>
          <i className="bi bi-arrow-clockwise" aria-hidden="true" /> {gettext("Refresh")}
        </button>
      </div>

      {query.isError && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The approvals failed to load: %(error)s"), { error: query.error.message })}
        </div>
      )}
      {query.isPending && <SkeletonChart height={200} />}
      {query.isSuccess && approvals.length === 0 && <p className="text-muted">{emptyMessage}</p>}
      {approvals.length > 0 && <ApprovalsTable approvals={approvals} sent={sent} onDecide={openDialog} />}

      {pending && (
        <DecisionDialog
          approval={pending.approval}
          decision={pending.decision}
          sending={mutation.isPending}
          error={mutation.error ? mutation.error.message : null}
          onSend={(reason) => mutation.mutate({ ...pending, reason })}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  );
}

export default ToolCallApprovals;
