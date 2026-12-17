/**
 * An MCP tool call that the prompt paused for: the tool, its server and the arguments that the LLM chose, with Allow
 * and Deny buttons. The MCPClient's requireConfirmation and confirmDestructive say which tools wait. A new message
 * instead of an answer declines the call.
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

function ToolConfirmation({ confirmation, onDecision, disabled = false }: ToolConfirmationProps) {
  const { toolCallId, server, tool } = confirmation;
  const text = argumentsText(confirmation.arguments);
  const decide = (decision: ToolDecision["decision"]) => onDecision({ toolCallId, decision });
  return (
    <div className="smarter-chat-confirmation" role="group" aria-label={gettext("Tool call confirmation")}>
      <p className="smarter-chat-confirmation-question">
        {interpolate(gettext("Allow %(tool)s of the %(server)s MCP server to run?"), { tool, server })}
      </p>
      {text && (
        <pre className="smarter-chat-confirmation-arguments" aria-label={gettext("Arguments")}>
          {text}
        </pre>
      )}
      <div className="smarter-chat-confirmation-actions">
        <button
          type="button"
          className="smarter-chat-confirmation-allow"
          onClick={() => decide("allow")}
          disabled={disabled}
        >
          {gettext("Allow")}
        </button>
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
