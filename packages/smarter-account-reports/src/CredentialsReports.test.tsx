import { footingProblems, tableCsv } from "@smarter/common/reports";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeCredentials, sessionContext } from "@/mocks/fixtures";
import { credentialsHandlers, errorHandlers, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { CredentialsReports } from "./CredentialsReports";
import { credentialsTable } from "./lib/credentials";

beforeEach(() => {
  server.use(...handlers());
});

describe("the credentials' table", () => {
  it("has each credential's use and expiry, and never a value", () => {
    const table = credentialsTable(makeCredentials());
    expect(footingProblems([table])).toEqual([]);
    expect(table.rows.map((row) => row[1].text)).toEqual(["Secret", "API key", "API key"]);
    expect(table.rows.map((row) => row[7].text)).toEqual(["2", "—", "—"]);
    expect(table.rows[1].map((cell) => cell.text).slice(2, 7)).toEqual([
      "Never used",
      "grace (inactive)",
      "Acme University",
      "Never",
      "Never",
    ]);
    const lines = tableCsv(table).split("\n");
    expect(lines[0]).toBe("name,kind,status,username,account,last_used_at,expires_at,used_by,created_at");
    expect(lines.at(-2)).toBe("total,3,,,,,,,");
  });
});

describe("CredentialsReports", () => {
  it("shows every credential, and those of one status", async () => {
    const user = userEvent.setup();
    render(<CredentialsReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("article", { name: "Credentials" })).toBeInTheDocument();
    expect(screen.getByText(/Expiring: within 30 days. Idle: not used for 90 days./)).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Expired" })).toHaveTextContent("1");
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(5);
    expect(screen.queryByRole("button", { name: "ada" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Show"), "Never used (1)");
    expect(screen.getByRole("row", { name: /old_laptop/ })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /production_backend/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Download/ })).toHaveAttribute("download", "credentials-never_used.csv");
    await user.selectOptions(screen.getByLabelText("Show"), "Idle (0)");
    expect(screen.getByText("No credentials.")).toBeInTheDocument();
  });

  it("opens an owner's detail", async () => {
    const onSelectUser = vi.fn();
    render(<CredentialsReports sessionContext={sessionContext} onSelectUser={onSelectUser} />);
    await userEvent.setup().click(await screen.findByRole("button", { name: "grace (inactive)" }));
    expect(onSelectUser).toHaveBeenCalledWith(8);
  });

  it("says that a user sees only their own, and the api's error", async () => {
    server.use(...credentialsHandlers(makeCredentials({ scope: "own" })));
    const { unmount } = render(<CredentialsReports sessionContext={sessionContext} />);
    expect(await screen.findByText("You see only your own credentials.")).toBeInTheDocument();
    unmount();
    server.use(...errorHandlers);
    render(<CredentialsReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
