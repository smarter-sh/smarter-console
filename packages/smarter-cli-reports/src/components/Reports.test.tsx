import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { currentBillingPeriod } from "@smarter/common/reports";

import { makeSuperuserReport, makeUsageReport, ownUsageReport, sessionContext } from "@/mocks/fixtures";
import { USAGE_URL, usageErrorHandlers, usageHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { Reports } from "./Reports";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

/** Answers the report, and keeps the query strings it was asked for. */
function recordingHandler(report = makeUsageReport()) {
  const searches: string[] = [];
  server.use(
    http.get(USAGE_URL, ({ request }) => {
      searches.push(new URL(request.url).search);
      return HttpResponse.json(report);
    }),
  );
  return searches;
}

function openReports() {
  const user = userEvent.setup();
  render(<Reports sessionContext={sessionContext} />);
  return user;
}

/** Chooses a report of the menu, once the range has loaded. */
async function chooseReport(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const choice = await screen.findByRole("button", { name });
  await vi.waitFor(() => expect(choice).toBeEnabled());
  await user.click(choice);
}

/** Runs a report, and returns its document. */
async function runReport(user: ReturnType<typeof userEvent.setup>, name: RegExp, title: string) {
  await chooseReport(user, name);
  await user.click(screen.getByRole("button", { name: "Run report" }));
  return screen.findByRole("article", { name: title });
}

describe("Reports", () => {
  it("offers a menu of reports", async () => {
    server.use(...usageHandlers());
    openReports();
    for (const name of [
      /^Activity by period/,
      /^Top 10/,
      /^Commands/,
      /^Kinds of resource/,
      /^Resources/,
      /^Failures/,
    ]) {
      expect(await screen.findByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("runs the activity by period, with its totals, chart and footed table", async () => {
    const searches = recordingHandler();
    const user = openReports();
    await chooseReport(user, /^Activity by period/);
    await user.selectOptions(screen.getByLabelText("Granularity"), "week");
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Activity by period" });
    const { start, end } = currentBillingPeriod();
    expect(searches.at(-1)).toBe(`?granularity=week&start=${start}&end=${end}`);
    expect(within(report).getByText(/Smarter cli · 2026-12-02 to 2026-12-08 \(UTC\)/)).toBeInTheDocument();
    expect(within(report).getByRole("group", { name: "Commands" })).toHaveTextContent("30");
    expect(within(report).getByRole("figure", { name: "Commands per day" })).toBeInTheDocument();
    await user.selectOptions(within(report).getByLabelText("Chart"), "newUsers");
    expect(within(report).getByRole("figure", { name: "New users per day" })).toBeInTheDocument();
    const rows = within(within(report).getByRole("table")).getAllByRole("row");
    expect(rows[rows.length - 1]).toHaveTextContent(/Total\s*30\s*2\s*2\s*1\s*1\s*1\s*0/);
    expect(within(report).queryByText("This table doesn't foot.")).not.toBeInTheDocument();
    const download = within(report).getByRole("link", { name: "Download Activity by period as CSV" });
    expect(download).toHaveAttribute("download", "smarter-cli-activity-by-day-2026-12-02-2026-12-08.csv");
  });

  it("gives every table of the failures a totals row", async () => {
    server.use(...usageHandlers());
    const user = openReports();
    const report = await runReport(user, /^Failures/, "Failures");
    const tables = within(report).getAllByRole("table");
    expect(tables).toHaveLength(2);
    for (const table of tables) {
      const rows = within(table).getAllByRole("row");
      expect(rows[rows.length - 1]).toHaveTextContent(/^Total.*2$/);
    }
  });

  it("says when a table doesn't foot", async () => {
    const report = makeUsageReport();
    server.use(...usageHandlers({ ...report, commands: report.commands.slice(1) }));
    const user = openReports();
    const document = await runReport(user, /^Commands/, "Commands");
    expect(within(document).getByRole("alert")).toHaveTextContent(
      "This table doesn't foot.Commands: the rows add up to 12, but the total is 30.Errors: the rows add up to 0, but the total is 2.",
    );
  });

  it("offers the accounts to a superuser only, and the users to an account's admins", async () => {
    server.use(...usageHandlers(ownUsageReport));
    const user = openReports();
    const users = await screen.findByRole("button", { name: /^Users/ });
    await vi.waitFor(() => expect(users).toBeDisabled());
    expect(users).toHaveTextContent("Only an account's admins see other users' commands.");
    expect(screen.getByRole("button", { name: /^Accounts/ })).toHaveTextContent(
      "Only a superuser sees other accounts' commands.",
    );
    const report = await runReport(user, /^Commands/, "Commands");
    expect(within(report).getByText(/Your own commands only\./)).toBeInTheDocument();
  });

  it("runs the accounts for a superuser", async () => {
    server.use(...usageHandlers(makeSuperuserReport()));
    const user = openReports();
    const report = await runReport(user, /^Accounts/, "Accounts");
    expect(within(report).getByText("Example Corp (3141-5926-5359)")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...usageErrorHandlers);
    const user = openReports();
    await user.click(await screen.findByRole("button", { name: /^Activity by period/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("start must not be after end.");
  });
});
