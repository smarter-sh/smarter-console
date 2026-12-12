import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeClassProgress, makeStudentProgress, ownClassProgress, sessionContext } from "@/mocks/fixtures";
import { CHOICES_URL, classProgressHandlers, errorHandlers, handlers, studentProgressHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { ClassProgressReports } from "./ClassProgressReports";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

/** The query strings that the apis were asked with, by the last part of their path. */
let searches: string[] = [];

beforeEach(() => {
  searches = [];
  server.events.removeAllListeners();
  server.events.on("request:start", ({ request }) => {
    const url = new URL(request.url);
    if (url.pathname.includes("progress")) searches.push(url.search);
  });
  server.use(...handlers());
});

describe("a class's progress", () => {
  it("shows who hasn't started first, and the class's figures", async () => {
    render(<ClassProgressReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("article", { name: "Class progress: Acme University" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Students" })).toHaveTextContent("2");
    expect(screen.getByRole("group", { name: "Not started" })).toHaveTextContent("1");
    expect(screen.getByRole("group", { name: "Deployed an LLMClient" })).toHaveTextContent("1");
    const rows = within(screen.getAllByRole("table")[0]).getAllByRole("row");
    expect(rows[1]).toHaveTextContent(/grace.*Not started.*Never/);
    expect(rows[2]).toHaveTextContent(/ada \*.*Active/);
    expect(screen.getByText(/Is in other accounts too/)).toBeInTheDocument();
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("chooses another class by name, and includes the accounts under it", async () => {
    const user = userEvent.setup();
    render(<ClassProgressReports sessionContext={sessionContext} />);
    const picker = await screen.findByRole("combobox", { name: "Class" });
    expect(picker).toHaveValue("Acme University");
    await user.clear(picker);
    await user.type(picker, "Glo");
    const suggestion = "Globex Bootcamp (1234-5678-0002)";
    const option = await screen.findByRole("option", { name: "Globex Bootcamp", hidden: true });
    expect(option).toHaveValue(suggestion);
    // a browser puts a chosen suggestion in the box at once.
    fireEvent.change(picker, { target: { value: suggestion } });
    expect(await screen.findByRole("article", { name: "Class progress: Globex Bootcamp" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Class" })).toHaveValue("Globex Bootcamp");
    await user.click(screen.getByRole("checkbox", { name: "Include the accounts under it (2)" }));
    expect(await screen.findByRole("columnheader", { name: "Account" })).toBeInTheDocument();
    expect(searches.at(-1)).toBe("?account=2&includeChildren=true");
  });

  it("names the class again when the box is left without a choice", async () => {
    const user = userEvent.setup();
    render(<ClassProgressReports sessionContext={sessionContext} />);
    const picker = await screen.findByRole("combobox", { name: "Class" });
    await user.type(picker, " x");
    await user.tab();
    expect(picker).toHaveValue("Acme University");
  });

  it("says when the accounts can't be suggested", async () => {
    server.use(http.get(CHOICES_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })));
    render(<ClassProgressReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });

  it("lists administrators when asked, by week", async () => {
    const user = userEvent.setup();
    render(<ClassProgressReports sessionContext={sessionContext} />);
    await user.click(await screen.findByRole("checkbox", { name: "Include administrators" }));
    await user.selectOptions(screen.getByLabelText("Period"), "week");
    await vi.waitFor(() => expect(searches).toContain("?granularity=week&includeAdministrators=true"));
  });

  it("offers an administrator no other class, and a student no choices", async () => {
    server.use(...classProgressHandlers(makeClassProgress({ scope: "account", childAccounts: 0 })));
    const { unmount } = render(<ClassProgressReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("checkbox", { name: "Include administrators" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Class" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /accounts under it/ })).not.toBeInTheDocument();
    unmount();
    server.use(...classProgressHandlers(ownClassProgress));
    render(<ClassProgressReports sessionContext={sessionContext} />);
    expect(await screen.findByText("You see only your own progress.")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("says that the journal is off, and the api's error", async () => {
    server.use(...classProgressHandlers(makeClassProgress({ journalEnabled: false })));
    const { unmount } = render(<ClassProgressReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("status")).toHaveTextContent("The journal is off");
    unmount();
    server.use(...errorHandlers);
    render(<ClassProgressReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Account 9 not found.")).toBeInTheDocument();
  });
});

describe("a student's progress", () => {
  it("opens from the class with its range, and returns to it", async () => {
    const user = userEvent.setup();
    render(<ClassProgressReports sessionContext={sessionContext} />);
    await user.type(await screen.findByLabelText("From"), "2026-12-01");
    await user.click(await screen.findByRole("button", { name: "ada *" }));
    expect(await screen.findByRole("article", { name: "ada" })).toBeInTheDocument();
    expect(searches.at(-1)).toBe("?start=2026-12-01");
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByText("Reached, date unknown")).toBeInTheDocument();
    for (const name of ["Milestones", "Failed requests", "Activity by day", "Resources owned"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the class/ }));
    expect(await screen.findByRole("article", { name: "Class progress: Acme University" })).toBeInTheDocument();
    expect(screen.getByLabelText("From")).toHaveValue("2026-12-01");
  });

  it("shows one who hasn't started, with the journal off", async () => {
    const [student] = makeClassProgress().students;
    server.use(
      ...studentProgressHandlers(
        makeStudentProgress({ student: { ...student, fullName: "", email: "" }, failures: [], journalEnabled: false }),
      ),
    );
    render(
      <ClassProgressReports sessionContext={sessionContext} choice="class-1-student-8" onChoose={() => undefined} />,
    );
    expect(await screen.findByRole("article", { name: "grace" })).toBeInTheDocument();
    expect(screen.getByText("Not started")).toBeInTheDocument();
    expect(screen.getByText("No request failed in this range.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("The journal is off");
  });
});
