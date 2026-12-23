import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { makePage, sessionContext } from "@/mocks/fixtures";
import { decideConflictHandlers, handlers, listErrorHandlers, listHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { ToolCallApprovals } from "./App";

/** The page, once its list has loaded. */
async function openPage() {
  const user = userEvent.setup();
  render(<ToolCallApprovals sessionContext={sessionContext} />);
  await screen.findByRole("table");
  return user;
}

describe("ToolCallApprovals", () => {
  it("shows the requests that wait, with their arguments and buttons", async () => {
    server.use(...handlers());
    await openPage();
    expect(screen.getByText("Approvals")).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    // the header, and the one request that waits.
    expect(rows).toHaveLength(2);
    const row = rows[1];
    expect(within(row).getByText("get_weather_alerts")).toBeInTheDocument();
    expect(within(row).getByText("weather")).toBeInTheDocument();
    expect(within(row).getByText("student_1")).toBeInTheDocument();
    expect(within(row).getByText('{"city":"Vancouver","days":3}')).toBeInTheDocument();
    expect(within(row).getByText("Waiting")).toBeInTheDocument();
    expect(within(row).getByText(/^Expires /)).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Allow" })).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Deny" })).toBeInTheDocument();
  });

  it("shows the decided requests too, with who decided and why", async () => {
    server.use(...handlers());
    const user = await openPage();
    await user.click(screen.getByRole("checkbox", { name: "Waiting only" }));
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getByText("Allowed")).toBeInTheDocument();
    expect(screen.getByText(/^By admin, /)).toBeInTheDocument();
    expect(screen.getByText("Fine for a forecast.")).toBeInTheDocument();
    expect(screen.getByText("A visitor")).toBeInTheDocument();
    expect(screen.getByText("Expired")).toBeInTheDocument();
    // only the request that waits can be decided.
    expect(screen.getAllByRole("button", { name: "Allow" })).toHaveLength(1);
  });

  it("says when nothing waits", async () => {
    server.use(...listHandlers(makePage([])));
    render(<ToolCallApprovals sessionContext={sessionContext} />);
    expect(await screen.findByText("No tool call is waiting for you.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Waiting only" }));
    expect(screen.getByText("You have no requests to decide.")).toBeInTheDocument();
  });

  it("allows a call with a note, then shows that the decision was sent", async () => {
    server.use(...handlers());
    const user = await openPage();
    await user.click(screen.getByRole("button", { name: "Allow" }));
    const dialog = screen.getByRole("dialog", { name: "Allow get_weather_alerts?" });
    expect(within(dialog).getByLabelText("The call's arguments")).toHaveTextContent('"city": "Vancouver"');
    await user.type(within(dialog).getByLabelText("A note for the LLM (optional)"), "Go ahead.");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    expect(await screen.findByText("Decision sent")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Allow" })).not.toBeInTheDocument();
  });

  it("keeps the dialog open with the server's message when it refuses", async () => {
    server.use(...listHandlers(), ...decideConflictHandlers);
    const user = await openPage();
    await user.click(screen.getByRole("button", { name: "Deny" }));
    const dialog = screen.getByRole("dialog", { name: "Deny get_weather_alerts?" });
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("The request no longer waits.");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deny" })).toBeInTheDocument();
  });

  it("Refresh shows how the decisions ended", async () => {
    server.use(...handlers());
    const user = await openPage();
    await user.click(screen.getByRole("button", { name: "Allow" }));
    await user.click(screen.getByRole("button", { name: "OK" }));
    await screen.findByText("Decision sent");
    await user.click(screen.getByRole("button", { name: /Refresh/ }));
    expect(screen.queryByText("Decision sent")).not.toBeInTheDocument();
  });

  it("says when the list fails", async () => {
    server.use(...listErrorHandlers);
    render(<ToolCallApprovals sessionContext={sessionContext} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("The approvals failed to load: Database unavailable");
  });
});
