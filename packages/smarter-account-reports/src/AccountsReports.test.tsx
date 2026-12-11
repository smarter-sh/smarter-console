import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { sessionContext } from "@/mocks/fixtures";
import { handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { AccountsReports } from "./AccountsReports";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("AccountsReports", () => {
  it("opens an account's detail from the summary, and returns", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    render(<AccountsReports sessionContext={sessionContext} />);
    await user.click(await screen.findByRole("button", { name: "Acme University" }));
    expect(await screen.findByRole("heading", { name: "Acme University" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the accounts/ }));
    expect(await screen.findByRole("button", { name: "Globex Bootcamp" })).toBeInTheDocument();
  });

  it("leaves the choice to its page, when it is given one", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    const onSelectAccount = vi.fn();
    const { rerender } = render(
      <AccountsReports sessionContext={sessionContext} accountId={null} onSelectAccount={onSelectAccount} />,
    );
    await user.click(await screen.findByRole("button", { name: "Globex Bootcamp" }));
    expect(onSelectAccount).toHaveBeenCalledWith(2);
    rerender(<AccountsReports sessionContext={sessionContext} accountId={1} onSelectAccount={onSelectAccount} />);
    await user.click(await screen.findByRole("button", { name: /Back to the accounts/ }));
    expect(onSelectAccount).toHaveBeenLastCalledWith(null);
  });
});
