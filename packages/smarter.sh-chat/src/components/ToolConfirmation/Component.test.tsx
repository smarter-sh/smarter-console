import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { toolConfirmation } from "@/mocks/fixtures";
import type { ToolConfirmation as ToolConfirmationType } from "@/types";
import ToolConfirmation from "@/components/ToolConfirmation/Component";

describe("ToolConfirmation", () => {
  it("asks whether to run the tool, with the arguments that the LLM chose, as text", () => {
    render(<ToolConfirmation confirmation={toolConfirmation} onDecision={() => {}} />);
    expect(screen.getByText("Allow create_issue of the github MCP server to run?")).toBeInTheDocument();
    const args = screen.getByLabelText("Arguments");
    expect(args).toHaveTextContent("Fix the login page");
    const expected = JSON.stringify(toolConfirmation.arguments, null, 2);
    expect(args).toHaveTextContent(expected, { normalizeWhitespace: false });
    expect(screen.getByText("Or send a new message to decline it.")).toBeInTheDocument();
  });

  it("answers allow or deny for the tool call", async () => {
    const onDecision = vi.fn();
    const user = userEvent.setup();
    render(<ToolConfirmation confirmation={toolConfirmation} onDecision={onDecision} />);
    await user.click(screen.getByRole("button", { name: "Allow" }));
    expect(onDecision).toHaveBeenLastCalledWith({ toolCallId: "call_Xb3k9", decision: "allow" });
    await user.click(screen.getByRole("button", { name: "Deny" }));
    expect(onDecision).toHaveBeenLastCalledWith({ toolCallId: "call_Xb3k9", decision: "deny" });
  });

  it("shows no arguments for a call without any, and a string as it is", () => {
    // the contract's arguments are any JSON value, which the generated type narrows to an object.
    const asArguments = (value: unknown) => value as ToolConfirmationType["arguments"];
    const { rerender } = render(
      <ToolConfirmation confirmation={{ ...toolConfirmation, arguments: {} }} onDecision={() => {}} />,
    );
    expect(screen.queryByLabelText("Arguments")).not.toBeInTheDocument();
    rerender(
      <ToolConfirmation confirmation={{ ...toolConfirmation, arguments: asArguments(null) }} onDecision={() => {}} />,
    );
    expect(screen.queryByLabelText("Arguments")).not.toBeInTheDocument();
    rerender(
      <ToolConfirmation
        confirmation={{ ...toolConfirmation, arguments: asArguments("<b>raw</b>") }}
        onDecision={() => {}}
      />,
    );
    expect(screen.getByLabelText("Arguments")).toHaveTextContent("<b>raw</b>");
  });

  it("disables its buttons", () => {
    render(<ToolConfirmation confirmation={toolConfirmation} onDecision={() => {}} disabled />);
    expect(screen.getByRole("button", { name: "Allow" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Deny" })).toBeDisabled();
  });
});
