import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { sessionContext } from "@/mocks/fixtures";
import { handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { AccountReports } from "./App";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("AccountReports", () => {
  it("opens a user's detail from the list, and returns", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    render(<AccountReports sessionContext={sessionContext} />);
    await user.click(await screen.findByRole("button", { name: "ada" }));
    expect(await screen.findByRole("heading", { name: "ada" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the users/ }));
    expect(await screen.findByRole("button", { name: "grace" })).toBeInTheDocument();
  });

  it("leaves the choice to its page, when it is given one", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    const onSelectUser = vi.fn();
    const { rerender } = render(
      <AccountReports sessionContext={sessionContext} userProfileId={null} onSelectUser={onSelectUser} />,
    );
    await user.click(await screen.findByRole("button", { name: "alan" }));
    expect(onSelectUser).toHaveBeenCalledWith(9);
    rerender(<AccountReports sessionContext={sessionContext} userProfileId={9} onSelectUser={onSelectUser} />);
    await user.click(await screen.findByRole("button", { name: /Back to the users/ }));
    expect(onSelectUser).toHaveBeenLastCalledWith(null);
  });
});
