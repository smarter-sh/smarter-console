import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { makeAccountSummary, ownAccountSummary, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, SUMMARY_URL, summaryHandlers, usersHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { AccountSummary } from "./AccountSummary";

describe("AccountSummary", () => {
  it("shows one row per account, with its users and its month's usage", async () => {
    server.use(...summaryHandlers(), ...usersHandlers());
    render(<AccountSummary sessionContext={sessionContext} />);
    expect(await screen.findByText("Acme University")).toBeInTheDocument();
    expect(screen.getByText("Globex Bootcamp")).toBeInTheDocument();
    const report = screen.getByRole("article", { name: "Account summary" });
    expect(within(report).getByRole("button", { name: "Print" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Last activity" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Users" })).toBeInTheDocument();
    expect(screen.getByText("Never")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Users" })).toHaveTextContent("5");
    expect(screen.getByLabelText("Month")).toHaveValue("2026-11");
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
  });

  it("asks for another month, and an account", async () => {
    const searches: string[] = [];
    server.use(
      http.get(SUMMARY_URL, ({ request }) => {
        searches.push(new URL(request.url).search);
        return HttpResponse.json(makeAccountSummary());
      }),
      ...usersHandlers(),
    );
    const user = userEvent.setup();
    render(<AccountSummary sessionContext={sessionContext} />);
    await screen.findByText("Acme University");
    // jsdom has no month picker to type into: the input's change is what the browser's picker sends.
    fireEvent.change(screen.getByLabelText("Month"), { target: { value: "2026-10" } });
    await vi.waitFor(() => expect(searches).toContain("?month=2026-10"));
    await user.type(screen.getByRole("combobox", { name: "Account" }), "acme");
    await vi.waitFor(() => expect(searches).toContain("?month=2026-10&account=acme"));
  });

  it("tells a member that they see no accounts", async () => {
    server.use(...summaryHandlers(ownAccountSummary), ...usersHandlers());
    render(<AccountSummary sessionContext={sessionContext} />);
    expect(await screen.findByText("Only an account's administrators see its summary.")).toBeInTheDocument();
    expect(screen.getByText("No accounts to show.")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<AccountSummary sessionContext={sessionContext} />);
    expect(await screen.findAllByText("Database unavailable")).not.toHaveLength(0);
  });
});
