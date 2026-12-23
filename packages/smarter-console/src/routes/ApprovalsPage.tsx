/**
 * /llm-tools/approvals: the tool calls that wait for an approver, @smarter/tool-call-approvals' page, with a session
 * context from the console's session, made once per session. Every signed-in user may open it; which requests they
 * see, and may decide, is the api's decision: those of which they are an approver. See
 * smarter.apps.backoffice.llmtool.views.approvals.
 */
import { ToolCallApprovals } from "@smarter/tool-call-approvals";
import { useMemo } from "react";

import { djangoSessionContext } from "@/lib/djangoSession";
import { APPROVALS_API_URL } from "@/lib/const";
import { useConsoleSession } from "@/session/context";

export function ApprovalsPage() {
  const { session } = useConsoleSession();
  const sessionContext = useMemo(() => (session ? djangoSessionContext(session, APPROVALS_API_URL) : null), [session]);
  if (!sessionContext) return null;
  return <ToolCallApprovals sessionContext={sessionContext} />;
}
