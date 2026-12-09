import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { makeObject, makeUsageReport, ownUsageReport, sessionContext } from "@/mocks/fixtures";
import { USAGE_URL, usageErrorHandlers, usageHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import Usage from "@/components/Usage/Component";
import { currentBillingPeriod } from "@/components/Usage/reports";
import * as print from "@/components/Usage/print";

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

function openUsageTab() {
  const user = userEvent.setup();
  render(<Usage sessionContext={sessionContext} object={makeObject(1)} onRequery={() => {}} />);
  return user;
}

/** Chooses a report of the menu, once the range has loaded. */
async function chooseReport(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const choice = await screen.findByRole("button", { name });
  await vi.waitFor(() => expect(choice).toBeEnabled());
  await user.click(choice);
}

describe("Usage", () => {
  it("offers a menu of reports, and nothing else until one is chosen", async () => {
    server.use(...usageHandlers());
    openUsageTab();
    const names = [/^Usage by period/, /^Top 10/, /^Usage by API key/, /^Usage by user/, /^Usage by model/, /^Errors/];
    for (const name of names) {
      expect(await screen.findByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("figure")).not.toBeInTheDocument();
  });

  it("runs the usage by period with its parameters, and shows it as a document", async () => {
    const searches = recordingHandler();
    const user = openUsageTab();
    await chooseReport(user, /^Usage by period/);
    expect(screen.getByRole("heading", { name: "Usage by period" })).toBeInTheDocument();
    // the form's default range is the current billing period.
    const period = currentBillingPeriod();
    expect(await screen.findByLabelText("From")).toHaveValue(period.start);
    expect(screen.getByLabelText("To")).toHaveValue(period.end);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Granularity"), "week");
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-01" } });
    await user.selectOptions(screen.getByLabelText("User"), "8");
    await user.selectOptions(screen.getByLabelText("API key"), "none");
    await user.click(screen.getByRole("button", { name: "Run report" }));

    const report = await screen.findByRole("article", { name: "Usage by period" });
    expect(searches.at(-1)).toBe(`?granularity=week&start=2026-11-01&end=${period.end}&user=8&apiKey=none`);
    expect(within(report).getByText(/Proxy first_example · 2026-12-02 to 2026-12-08 \(UTC\)/)).toBeInTheDocument();
    expect(within(report).getByRole("group", { name: "Requests" })).toHaveTextContent("30");
    expect(within(report).getByRole("group", { name: "Cost" })).toHaveTextContent("$0.45");
    expect(within(report).getByRole("figure", { name: "Cost per day" })).toBeInTheDocument();
    await user.selectOptions(within(report).getByLabelText("Chart"), "totalTokens");
    expect(within(report).getByRole("figure", { name: "Tokens per day" })).toBeInTheDocument();

    const rows = within(within(report).getByRole("table")).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("Dec 2, 2026");
    expect(rows[rows.length - 1]).toHaveTextContent(/Total\s*30\s*1\s*3\.3%\s*3,000\s*1,500\s*4,500\s*\$0\.45/);
    const download = within(report).getByRole("link", { name: "Download Usage by period as CSV" });
    expect(download).toHaveAttribute("download", "first_example-usage-by-day-2026-12-02-2026-12-08.csv");
    expect(decodeURIComponent(download.getAttribute("href") ?? "")).toContain("2026-12-08,8,0,0,800");
  });

  it("names the report's filters", async () => {
    server.use(...usageHandlers(makeUsageReport({ user: 8, apiKey: "none" })));
    const user = openUsageTab();
    await chooseReport(user, /^Errors/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Errors" });
    expect(within(report).getByText(/User: staff · API key: No API key/)).toBeInTheDocument();
    expect(within(report).getByRole("figure", { name: "Errors per day" })).toBeInTheDocument();
    const headings = within(report).getAllByRole("heading", { level: 4 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Errors by period",
      "Errors by status",
      "Errors by API key",
      "Errors by user",
    ]);
  });

  it("ranks the top 10 by the chosen metric", async () => {
    const searches = recordingHandler();
    const user = openUsageTab();
    await chooseReport(user, /^Top 10/);
    expect(screen.queryByLabelText("Granularity")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Rank by"), "requests");
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Top 10" });
    const { start, end } = currentBillingPeriod();
    expect(searches.at(-1)).toBe(`?granularity=day&start=${start}&end=${end}`);
    const headings = within(report).getAllByRole("heading", { level: 4 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Top 10 users by requests",
      "Top 10 API keys by requests",
      "Top 10 models by requests",
      "Top 10 paths by requests",
      "Top 10 days by requests",
    ]);
    // the ranking is the run's: changing the form doesn't change the report until it runs again.
    await user.selectOptions(screen.getByLabelText("Rank by"), "errors");
    expect(within(report).getByRole("heading", { name: "Top 10 days by requests" })).toBeInTheDocument();
  });

  it("offers the usage by account only to a superuser", async () => {
    server.use(...usageHandlers());
    openUsageTab();
    const byAccount = await screen.findByRole("button", { name: /^Usage by account/ });
    await vi.waitFor(() => expect(byAccount).toBeDisabled());
    expect(byAccount).toHaveTextContent("Only a superuser sees other accounts' requests.");
  });

  it("runs the usage by account for a superuser", async () => {
    server.use(...usageHandlers(makeUsageReport({ scope: "all" })));
    const user = openUsageTab();
    await chooseReport(user, /^Usage by account/);
    expect(screen.queryByLabelText("User")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by account" });
    expect(within(report).getByText("Acme Corp (3141-5926-5359)")).toBeInTheDocument();
  });

  it("runs the usage by API key, with the user filter alone", async () => {
    const searches = recordingHandler();
    const user = openUsageTab();
    await chooseReport(user, /^Usage by API key/);
    expect(screen.queryByLabelText("Granularity")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("API key")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by API key" });
    const { start, end } = currentBillingPeriod();
    expect(searches.at(-1)).toBe(`?granularity=day&start=${start}&end=${end}`);
    expect(within(report).getByText("production_backend")).toBeInTheDocument();
    expect(within(report).queryByRole("figure")).not.toBeInTheDocument();
  });

  it("prints the report alone, and goes back to the menu", async () => {
    server.use(...usageHandlers());
    const printElement = vi.spyOn(print, "printElement").mockImplementation(() => {});
    const user = openUsageTab();
    await chooseReport(user, /^Usage by user/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by user" });
    await user.click(within(report).getByRole("button", { name: "Print" }));
    expect(printElement).toHaveBeenCalledWith(report, "first_example — Usage by user, 2026-12-02 – 2026-12-08");

    await user.click(screen.getByRole("button", { name: "All reports" }));
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Usage by user/ })).toBeInTheDocument();
  });

  it("offers the filters only the range's users and API keys", async () => {
    server.use(...usageHandlers(makeUsageReport({ users: [], apiKeys: [] })));
    const user = openUsageTab();
    await chooseReport(user, /^Usage by period/);
    expect(await screen.findByLabelText("User")).toBeInTheDocument();
    // the range has no keys: only "All API keys".
    expect(within(screen.getByLabelText("API key")).getAllByRole("option")).toHaveLength(1);
  });

  it("offers a user who sees only their own requests no report by user, and no user filter", async () => {
    server.use(...usageHandlers(ownUsageReport));
    const user = openUsageTab();
    const byUser = await screen.findByRole("button", { name: /^Usage by user/ });
    await vi.waitFor(() => expect(byUser).toBeDisabled());
    expect(byUser).toHaveTextContent("Only an account's admins see other users' requests.");
    await chooseReport(user, /^Usage by period/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by period" });
    expect(screen.queryByLabelText("User")).not.toBeInTheDocument();
    expect(within(report).getByText(/Your own requests only\./)).toBeInTheDocument();
  });

  it("says when a table has no rows", async () => {
    const empty = makeUsageReport({
      totals: { requests: 0, errors: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0 },
      users: [],
      apiKeys: [],
    });
    server.use(...usageHandlers(empty));
    const user = openUsageTab();
    await chooseReport(user, /^Usage by API key/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by API key" });
    expect(within(report).getByText("No requests in this range.")).toBeInTheDocument();
    expect(within(report).getByRole("group", { name: "Error rate" })).toHaveTextContent("–");
  });

  it("shows the api's error", async () => {
    server.use(...usageErrorHandlers);
    const user = openUsageTab();
    await user.click(await screen.findByRole("button", { name: /^Usage by period/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The usage report failed: start must not be after end.");
  });
});
