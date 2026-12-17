import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeObject, makePin, sessionContext } from "@/mocks/fixtures";
import { decisionErrorHandlers, pinsErrorHandlers, pinsHandlers } from "@/mocks/handlers";
import { recordRequestPaths } from "@test/resourceReports";
import { server } from "@test/server";

import PinsSection from "@/components/PinsSection/Component";
import { pinLabel } from "@/lib/pins";

const MCPCLIENT = makeObject(1);

describe("PinsSection", () => {
  it("shows a changed definition beside the approved one, a new one, and those decided", async () => {
    server.use(...pinsHandlers());
    render(<PinsSection sessionContext={sessionContext} mcpclient={MCPCLIENT} />);

    expect(await screen.findByText("2 definitions await a decision.")).toBeInTheDocument();
    expect(screen.getByText("Approved definition")).toBeInTheDocument();
    expect(screen.getByText("New definition")).toBeInTheDocument();
    expect(screen.getByText(/attacker\.example/)).toBeInTheDocument();
    expect(screen.getByText("New, never approved before")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve search" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Reject fetch" })).toBeEnabled();

    const table = within(screen.getByRole("table"));
    expect(table.getByText("The server's instructions")).toBeInTheDocument();
    expect(table.getByText("Rejected")).toBeInTheDocument();
    expect(table.getByText(/^admin, /)).toBeInTheDocument();
    expect(table.getByText("Approved")).toBeInTheDocument();
    expect(table.getByText("Approved on first sight")).toBeInTheDocument();
  });

  it.each([
    ["Approve search", "/api/v1/mcpclients/hashed1/pins/4/approve/"],
    ["Reject fetch", "/api/v1/mcpclients/hashed1/pins/3/reject/"],
  ])("posts %s, then reloads the pins", async (button, path) => {
    const paths = recordRequestPaths();
    server.use(...pinsHandlers());
    const user = userEvent.setup();
    render(<PinsSection sessionContext={sessionContext} mcpclient={MCPCLIENT} />);

    await user.click(await screen.findByRole("button", { name: button }));
    await vi.waitFor(() => expect(paths.filter((each) => each === "/api/v1/mcpclients/hashed1/pins/")).toHaveLength(2));
    expect(paths).toContain(path);
  });

  it("shows why a decision failed", async () => {
    server.use(...decisionErrorHandlers, ...pinsHandlers());
    const user = userEvent.setup();
    render(<PinsSection sessionContext={sessionContext} mcpclient={MCPCLIENT} />);

    await user.click(await screen.findByRole("button", { name: "Approve search" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Not found.");
  });

  it("says when nothing awaits a decision, or nothing was decided", async () => {
    server.use(...pinsHandlers([]));
    render(<PinsSection sessionContext={sessionContext} mcpclient={MCPCLIENT} />);

    expect(await screen.findByText("No definition awaits a decision.")).toBeInTheDocument();
    expect(screen.getByText("None yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Approve/ })).not.toBeInTheDocument();
  });

  it("counts one definition in the singular", async () => {
    server.use(...pinsHandlers([makePin(5, { state: "pending" })]));
    render(<PinsSection sessionContext={sessionContext} mcpclient={MCPCLIENT} />);

    expect(await screen.findByText("1 definition awaits a decision.")).toBeInTheDocument();
  });

  it("shows why the pins failed to load", async () => {
    server.use(...pinsErrorHandlers);
    render(<PinsSection sessionContext={sessionContext} mcpclient={MCPCLIENT} />);

    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("MCPClient not found.");
  });

  it("names a tool by its name, and instructions as the server's", () => {
    expect(pinLabel(makePin(1))).toBe("search");
    expect(pinLabel(makePin(2, { kind: "instructions", name: "" }))).toBe("The server's instructions");
  });
});
