import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { makeHistoryEntry, makeHistoryPage, sessionContext } from "@/mocks/fixtures";
import { historyErrorHandlers, historyHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { commandName } from "../lib/reports";

import { History } from "./History";

function openHistory() {
  const user = userEvent.setup();
  render(<History sessionContext={sessionContext} />);
  return user;
}

describe("History", () => {
  it("lists the commands, newest first, and loads the next page", async () => {
    server.use(...historyHandlers());
    const user = openHistory();
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(6);
    expect(rows[1]).toHaveTextContent("admin");
    expect(rows[1]).toHaveTextContent("ci_pipeline");
    expect(rows[1]).toHaveTextContent("apply LLMClient → support_bot");
    expect(rows[5]).toHaveTextContent("The manifest is invalid: spec.provider is required.");
    expect(screen.getByRole("status")).toHaveTextContent("5 commands shown");
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("8 commands shown")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("shows the failed commands only, and the changes only", async () => {
    server.use(...historyHandlers());
    const user = openHistory();
    await screen.findByRole("table");
    await user.click(screen.getByLabelText("Errors only"));
    expect(await screen.findByText("1 command shown")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Errors only"));
    await user.click(screen.getByLabelText("Changes only"));
    expect(await screen.findByText("No command has changed a resource.")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Errors only"));
    expect(await screen.findByText("No command has failed.")).toBeInTheDocument();
  });

  it("says when there are none, for a user who sees their own only", async () => {
    server.use(...historyHandlers([makeHistoryPage(0, 0, null, { scope: "own" })]));
    const user = openHistory();
    expect(await screen.findByText("No commands yet.")).toBeInTheDocument();
    expect(screen.getByText("Your own commands only.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(screen.getByText("No commands yet.")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...historyErrorHandlers);
    openHistory();
    expect(await screen.findByRole("alert")).toHaveTextContent("The history failed: Database unavailable");
  });

  it("names a command by what it was sent to", () => {
    expect(commandName(makeHistoryEntry(0, { targetName: "", targetLocator: "" }))).toBe("apply LLMClient");
    expect(commandName(makeHistoryEntry(0, { targetName: "" }))).toBe("apply LLMClient → llmclient-r12");
    expect(commandName(makeHistoryEntry(0, { thing: "" }))).toBe("apply → support_bot");
  });
});
