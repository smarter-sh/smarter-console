import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeBand, makeUser, makeUsersReport, ownUsersReport, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, usersHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { UsersReport } from "./UsersReport";

describe("UsersReport", () => {
  it("bands the users by account, with their status, last login, lifetime usage and subtotals", async () => {
    server.use(...usersHandlers());
    render(<UsersReport sessionContext={sessionContext} onSelectUser={vi.fn()} />);
    const table = await screen.findByRole("table");
    const report = screen.getByRole("article", { name: "Users by account" });
    expect(within(report).getByRole("button", { name: "Print" })).toBeInTheDocument();
    expect(within(report).getByText("Every account that you may see.")).toBeInTheDocument();
    const bands = within(table).getAllByRole("rowgroup");
    // the header, two bands and the totals.
    expect(bands).toHaveLength(4);
    expect(within(bands[1]).getByText("Acme University")).toBeInTheDocument();
    expect(within(bands[1]).getByText("Administrator")).toBeInTheDocument();
    expect(within(bands[1]).getByText("Inactive")).toBeInTheDocument();
    expect(within(bands[1]).getByText("Never")).toBeInTheDocument();
    expect(within(bands[1]).getByText("Subtotal, Acme University")).toBeInTheDocument();
    expect(within(bands[2]).getByText("Globex Bootcamp")).toBeInTheDocument();
    expect(within(bands[3]).getByText("Total")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download the users as CSV" })).toHaveAttribute(
      "download",
      "users-by-account.csv",
    );
  });

  it("filters by account, and suggests the accounts as the user types", async () => {
    server.use(...usersHandlers());
    const user = userEvent.setup();
    render(<UsersReport sessionContext={sessionContext} onSelectUser={vi.fn()} />);
    expect(await screen.findByText("Globex Bootcamp")).toBeInTheDocument();
    const box = screen.getByRole("combobox", { name: "Account" });
    await user.type(box, "acme");
    await vi.waitFor(() => expect(screen.queryByText("Globex Bootcamp")).not.toBeInTheDocument());
    expect(screen.getByText("Subtotal, Acme University")).toBeInTheDocument();
    // the box's suggestions: a datalist's options, which the browser shows, named by their account numbers.
    expect(box).toHaveAttribute("list");
    await vi.waitFor(() => expect(screen.getAllByRole("option", { hidden: true })).toHaveLength(1));
    expect(screen.getByRole("option", { hidden: true })).toHaveTextContent("1234-5678-0001");
  });

  it("opens a user", async () => {
    server.use(...usersHandlers());
    const user = userEvent.setup();
    const onSelectUser = vi.fn();
    render(<UsersReport sessionContext={sessionContext} onSelectUser={onSelectUser} />);
    await user.click(await screen.findByRole("button", { name: "grace" }));
    expect(onSelectUser).toHaveBeenCalledWith(8);
  });

  it("says when nobody matches, or it is the user alone", async () => {
    server.use(...usersHandlers(ownUsersReport));
    const user = userEvent.setup();
    render(<UsersReport sessionContext={sessionContext} onSelectUser={vi.fn()} />);
    expect(await screen.findByText("Yourself only.")).toBeInTheDocument();
    await user.type(screen.getByRole("combobox", { name: "Account" }), "nobody");
    expect(await screen.findByText("No users match.")).toBeInTheDocument();
  });

  it("says when a band doesn't foot", async () => {
    const report = makeUsersReport({
      accounts: [makeBand(1, "Acme University", [makeUser()], { totals: makeUsersReport().totals })],
    });
    server.use(...usersHandlers(report));
    render(<UsersReport sessionContext={sessionContext} onSelectUser={vi.fn()} />);
    expect(await screen.findByText("This table doesn't foot.")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<UsersReport sessionContext={sessionContext} onSelectUser={vi.fn()} />);
    expect(await screen.findAllByText("Database unavailable")).not.toHaveLength(0);
  });
});
