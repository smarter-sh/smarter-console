/**
 * A tool call that the prompt paused for: the tool, its server and the arguments that the LLM chose.
 *
 * - A call that waits for the user (an MCPClient's requireConfirmation and confirmDestructive) has Allow and Deny
 *   buttons. A new message instead of an answer declines the call. One that the user may agree to for good, e.g. a command
 *   that App Builder runs on their computer, has an Always allow button too.
 * - A call that waits for one of the LLMClient's approvers says so, and when the request expires, with a Cancel
 *   button, whose answer is a deny that cancels the request. The chat accepts no new message meanwhile.
 *
 * The arguments come from the LLM, so they are rendered as text, never as html.
 */
import { gettext, interpolate } from "@/lib/i18n";
import type { ToolConfirmation as ToolConfirmationType, ToolDecision } from "@/types";
import "@/components/ToolConfirmation/styles.css";

interface ToolConfirmationProps {
  confirmation: ToolConfirmationType;
  /** Called with the user's answer. */
  onDecision: (decision: ToolDecision) => void;
  /** true while a prompt runs, so that the buttons can't send a second answer. */
  disabled?: boolean;
}

/** The arguments as indented JSON, or nothing for a call without arguments. */
function argumentsText(args: ToolConfirmationType["arguments"]): string | null {
  if (args === null || args === undefined) return null;
  if (typeof args === "object" && Object.keys(args).length === 0) return null;
  if (typeof args === "string") return args;
  return JSON.stringify(args, null, 2);
}

/** When a request expires, in the reader's language, or null if it has no valid time. */
function expiryText(expiresAt: string | null | undefined): string | null {
  if (!expiresAt) return null;
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** The arguments, as text, never html. */
function ArgumentsBlock({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <pre className="smarter-chat-confirmation-arguments" aria-label={gettext("Arguments")}>
      {text}
    </pre>
  );
}

/** A call that waits for one of the LLMClient's approvers, which the person may only cancel. */
function ApprovalWait({ confirmation, onDecision, disabled = false }: ToolConfirmationProps) {
  const { toolCallId, server, tool } = confirmation;
  const expiry = expiryText(confirmation.expiresAt);
  return (
    <div
      className="smarter-chat-confirmation smarter-chat-approval"
      role="group"
      aria-label={gettext("Waiting for approval")}
    >
      <p className="smarter-chat-confirmation-question" aria-live="polite">
        {interpolate(gettext("Waiting for an approver to allow %(tool)s of %(server)s to run."), { tool, server })}
      </p>
      <ArgumentsBlock text={argumentsText(confirmation.arguments)} />
      {expiry && (
        <p className="smarter-chat-confirmation-hint">
          {interpolate(gettext("If nobody decides by %(time)s, the request is denied."), { time: expiry })}
        </p>
      )}
      <div className="smarter-chat-confirmation-actions">
        <button
          type="button"
          className="smarter-chat-confirmation-cancel"
          onClick={() => onDecision({ toolCallId, decision: "deny" })}
          disabled={disabled}
        >
          {gettext("Cancel the request")}
        </button>
      </div>
    </div>
  );
}

function ToolConfirmation({ confirmation, onDecision, disabled = false }: ToolConfirmationProps) {
  if (confirmation.waitsFor === "approver") {
    return <ApprovalWait confirmation={confirmation} onDecision={onDecision} disabled={disabled} />;
  }
  const { toolCallId, server, tool } = confirmation;
  const text = argumentsText(confirmation.arguments);
  // a call that may be allowed for good is the assistant's own, e.g. App Builder's, rather than an MCP server's.
  const question = confirmation.canAlwaysAllow
    ? gettext("Allow %(server)s to do this: %(tool)s?")
    : gettext("Allow %(tool)s of the %(server)s MCP server to run?");
  const decide = (decision: ToolDecision["decision"]) => onDecision({ toolCallId, decision });
  return (
    <div className="smarter-chat-confirmation" role="group" aria-label={gettext("Tool call confirmation")}>
      <p className="smarter-chat-confirmation-question">{interpolate(question, { tool, server })}</p>
      <ArgumentsBlock text={text} />
      <div className="smarter-chat-confirmation-actions">
        <button
          type="button"
          className="smarter-chat-confirmation-allow"
          onClick={() => decide("allow")}
          disabled={disabled}
        >
          {gettext("Allow")}
        </button>
        {confirmation.canAlwaysAllow && (
          <button
            type="button"
            className="smarter-chat-confirmation-always"
            onClick={() => onDecision({ toolCallId, decision: "allow", always: true })}
            disabled={disabled}
          >
            {gettext("Always allow")}
          </button>
        )}
        <button
          type="button"
          className="smarter-chat-confirmation-deny"
          onClick={() => decide("deny")}
          disabled={disabled}
        >
          {gettext("Deny")}
        </button>
      </div>
      <p className="smarter-chat-confirmation-hint">{gettext("Or send a new message to decline it.")}</p>
    </div>
  );
}

export default ToolConfirmation;
