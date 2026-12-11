import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { makeAccountDetail, sessionContext } from "@/mocks/fixtures";
import { ACCOUNT_DETAIL_URL, accountDetailHandlers, errorHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { AccountDetail } from "./AccountDetail";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("AccountDetail", () => {
  it("shows the account, its figures, its usage by month, its resources and its activity", async () => {
    server.use(...accountDetailHandlers());
    render(<AccountDetail sessionContext={sessionContext} accountId={1} />);
    expect(await screen.findByRole("heading", { name: "Acme University" })).toBeInTheDocument();
    const report = screen.getByRole("article", { name: "Acme University" });
    expect(within(report).getByRole("button", { name: "Print" })).toBeInTheDocument();
    expect(screen.getByText("1 Campus Way, Vancouver, BC, CA")).toBeInTheDocument();
    expect(screen.getByText("America/Vancouver")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Users" })).toHaveTextContent("3");
    expect(screen.getByRole("group", { name: "Resources" })).toHaveTextContent("6");
    expect(screen.getByRole("group", { name: "Pending deployments" })).toHaveTextContent("1");
    expect(screen.getByRole("heading", { name: "Usage by month, 2026-09-01 to 2026-11-30" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Resources" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recent activity" })).toBeInTheDocument();
    expect(screen.getByText("2 commands")).toBeInTheDocument();
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Back to the accounts/ })).not.toBeInTheDocument();
  });

  it("asks for another range, and goes back", async () => {
    const searches: string[] = [];
    server.use(
      http.get(ACCOUNT_DETAIL_URL, ({ request }) => {
        searches.push(new URL(request.url).search);
        return HttpResponse.json(makeAccountDetail({ parent: "Acme Group", isActive: false, isDefaultAccount: true }));
      }),
    );
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<AccountDetail sessionContext={sessionContext} accountId={1} onBack={onBack} />);
    expect(await screen.findByText("Acme Group")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    await user.type(screen.getByLabelText("From"), "2026-01-01");
    await vi.waitFor(() => expect(searches).toContain("?start=2026-01-01"));
    await user.click(screen.getByRole("button", { name: /Back to the accounts/ }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<AccountDetail sessionContext={sessionContext} accountId={1} />);
    expect(await screen.findByText("Account 1 not found.")).toBeInTheDocument();
  });
});
