import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { sessionContext } from "@/mocks/fixtures";
import { handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { CliReports } from "./App";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("CliReports", () => {
  it("shows the reports, then the history", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    render(<CliReports sessionContext={sessionContext} />);
    expect(screen.getByText("CLI Activity")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Reports" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByRole("button", { name: /^Activity by period/ })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "History" }));
    expect(screen.getByRole("tab", { name: "History" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Activity by period/ })).not.toBeInTheDocument();
  });
});
