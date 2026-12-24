import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { approvalConfirmation, toolConfirmation } from "@/mocks/fixtures";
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

  it("lets the user agree for good, only to a call that allows it", async () => {
    const onDecision = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<ToolConfirmation confirmation={toolConfirmation} onDecision={onDecision} />);
    expect(screen.queryByRole("button", { name: "Always allow" })).not.toBeInTheDocument();
    rerender(<ToolConfirmation confirmation={{ ...toolConfirmation, canAlwaysAllow: true }} onDecision={onDecision} />);
    expect(screen.getByText("Allow github to do this: create_issue?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Always allow" }));
    expect(onDecision).toHaveBeenCalledWith({ toolCallId: "call_Xb3k9", decision: "allow", always: true });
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

  describe("a call that waits for an approver", () => {
    it("says that it waits, with the arguments and when the request expires, and offers only a cancel", () => {
      render(<ToolConfirmation confirmation={approvalConfirmation} onDecision={() => {}} />);
      const group = screen.getByRole("group", { name: "Waiting for approval" });
      expect(group).toHaveTextContent("Waiting for an approver to allow stackademy_sql of stackademy_sql to run.");
      expect(screen.getByLabelText("Arguments")).toHaveTextContent("Python 101");
      const expiry = new Date("2026-12-24T09:30:00Z").toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
      expect(group).toHaveTextContent(`If nobody decides by ${expiry}, the request is denied.`);
      expect(screen.queryByRole("button", { name: "Allow" })).not.toBeInTheDocument();
      expect(screen.queryByText("Or send a new message to decline it.")).not.toBeInTheDocument();
    });

    it("cancels the request with a deny", async () => {
      const onDecision = vi.fn();
      const user = userEvent.setup();
      render(<ToolConfirmation confirmation={approvalConfirmation} onDecision={onDecision} />);
      await user.click(screen.getByRole("button", { name: "Cancel the request" }));
      expect(onDecision).toHaveBeenCalledWith({ toolCallId: "call_Ap7q2", decision: "deny" });
    });

    it("leaves out an expiry that is missing or not a time", () => {
      const { rerender } = render(
        <ToolConfirmation confirmation={{ ...approvalConfirmation, expiresAt: null }} onDecision={() => {}} />,
      );
      expect(screen.queryByText(/If nobody decides by/)).not.toBeInTheDocument();
      rerender(
        <ToolConfirmation confirmation={{ ...approvalConfirmation, expiresAt: "soon" }} onDecision={() => {}} />,
      );
      expect(screen.queryByText(/If nobody decides by/)).not.toBeInTheDocument();
    });

    it("disables its cancel", () => {
      render(<ToolConfirmation confirmation={approvalConfirmation} onDecision={() => {}} disabled />);
      expect(screen.getByRole("button", { name: "Cancel the request" })).toBeDisabled();
    });
  });
});
