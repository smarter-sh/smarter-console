import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import {
  makeBilling,
  makeObject,
  makeUsageReport,
  ownUsageReport,
  sessionContext,
  superuserUsageReport,
} from "@/mocks/fixtures";
import { USAGE_URL, usageErrorHandlers, usageHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { currentBillingPeriod } from "@smarter/common/reports";

import Reports from "@/components/Reports/Component";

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

function openReportsTab() {
  const user = userEvent.setup();
  render(<Reports sessionContext={sessionContext} object={makeObject(1)} onRequery={() => {}} />);
  return user;
}

/** Chooses a report of the menu, once the range has loaded. */
async function chooseReport(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const choice = await screen.findByRole("button", { name });
  await vi.waitFor(() => expect(choice).toBeEnabled());
  await user.click(choice);
}

describe("Reports", () => {
  it("offers a menu of reports, and nothing else until one is chosen", async () => {
    server.use(...usageHandlers());
    openReportsTab();
    const names = [/^Usage by period/, /^Top 10/, /^Usage by API key/, /^Usage by user/, /^Usage by model/];
    for (const name of names) {
      expect(await screen.findByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: /^Usage by source/ })).toBeInTheDocument();
    // the billing is a superuser's.
    expect(screen.queryByRole("button", { name: /^Provider billing/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("figure")).not.toBeInTheDocument();
  });

  it("runs the usage by period with its parameters, and shows it as a document", async () => {
    const searches = recordingHandler();
    const user = openReportsTab();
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
    expect(within(report).getByText(/Provider first_example · 2026-12-02 to 2026-12-08 \(UTC\)/)).toBeInTheDocument();
    expect(within(report).getByRole("group", { name: "Calls" })).toHaveTextContent("30");
    expect(within(report).getByRole("group", { name: "Cost recorded by Smarter" })).toHaveTextContent("$0.45");
    expect(
      within(report).getByText("1 call used a model that has no LLM price, so its cost counts as $0."),
    ).toBeInTheDocument();
    expect(within(report).getByRole("figure", { name: "Cost per day" })).toBeInTheDocument();
    await user.selectOptions(within(report).getByLabelText("Chart"), "totalTokens");
    expect(within(report).getByRole("figure", { name: "Tokens per day" })).toBeInTheDocument();

    const rows = within(within(report).getByRole("table")).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("Dec 2, 2026");
    expect(rows[rows.length - 1]).toHaveTextContent(/Total\s*30\s*3,000\s*1,500\s*4,500\s*\$0\.45\s*1/);
    const download = within(report).getByRole("link", { name: "Download Usage by period as CSV" });
    expect(download).toHaveAttribute("download", "first_example-usage-by-day-2026-12-02-2026-12-08.csv");
    expect(decodeURIComponent(download.getAttribute("href") ?? "")).toContain("2026-12-08,8,800,400,1200,0.12,0");
  });

  it("names the report's filters", async () => {
    server.use(...usageHandlers(makeUsageReport({ user: 8, apiKey: "none" })));
    const user = openReportsTab();
    await chooseReport(user, /^Usage by source/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by source" });
    expect(within(report).getByText(/User: staff · API key: No API key/)).toBeInTheDocument();
    expect(within(report).getByText("(deleted Guardrail)")).toBeInTheDocument();
    expect(within(report).queryByRole("figure")).not.toBeInTheDocument();
  });

  it("names a filter by its id when the range doesn't have it", async () => {
    server.use(...usageHandlers(makeUsageReport({ user: 99, apiKey: "gone-key", users: [], apiKeys: [] })));
    const user = openReportsTab();
    await chooseReport(user, /^Usage by model/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by model" });
    expect(within(report).getByText(/User: 99 · API key: gone-key/)).toBeInTheDocument();
  });

  it("ranks the top 10 by the chosen metric", async () => {
    const searches = recordingHandler();
    const user = openReportsTab();
    await chooseReport(user, /^Top 10/);
    expect(screen.queryByLabelText("Granularity")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Rank by"), "requests");
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Top 10" });
    const { start, end } = currentBillingPeriod();
    expect(searches.at(-1)).toBe(`?granularity=day&start=${start}&end=${end}`);
    const headings = within(report).getAllByRole("heading", { level: 4 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Top 10 users by calls",
      "Top 10 API keys by calls",
      "Top 10 models by calls",
      "Top 10 sources by calls",
      "Top 10 days by calls",
    ]);
    // the ranking is the run's: changing the form doesn't change the report until it runs again.
    await user.selectOptions(screen.getByLabelText("Rank by"), "cost");
    expect(within(report).getByRole("heading", { name: "Top 10 days by calls" })).toBeInTheDocument();
  });

  it("offers the usage by account only to a superuser", async () => {
    server.use(...usageHandlers());
    openReportsTab();
    const byAccount = await screen.findByRole("button", { name: /^Usage by account/ });
    await vi.waitFor(() => expect(byAccount).toBeDisabled());
    expect(byAccount).toHaveTextContent("Only a superuser sees other accounts' calls.");
  });

  it("runs the usage by account for a superuser", async () => {
    server.use(...usageHandlers(superuserUsageReport));
    const user = openReportsTab();
    await chooseReport(user, /^Usage by account/);
    expect(screen.queryByLabelText("User")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by account" });
    expect(within(report).getByText("Acme Corp (3141-5926-5359)")).toBeInTheDocument();
  });

  it("shows a superuser the provider's billing, with the platform's key marked", async () => {
    const searches = recordingHandler(superuserUsageReport);
    const user = openReportsTab();
    await chooseReport(user, /^Provider billing/);
    expect(screen.queryByLabelText("User")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("API key")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Granularity")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Provider billing" });
    const { start, end } = currentBillingPeriod();
    expect(searches.at(-1)).toBe(`?granularity=day&start=${start}&end=${end}`);
    expect(within(report).getByRole("group", { name: "Billed by the provider" })).toHaveTextContent("$0.75");
    expect(within(report).getByRole("group", { name: "Recorded by Smarter" })).toHaveTextContent("$0.45");
    expect(within(report).getByRole("group", { name: "Not recorded by Smarter" })).toHaveTextContent("$0.30");
    expect(within(report).getByText(/Read from openai at/)).toBeInTheDocument();
    expect(within(report).getByRole("figure", { name: "Billed per day" })).toBeInTheDocument();
    const headings = within(report).getAllByRole("heading", { level: 4 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Billed by day",
      "Billed by line item",
      "Billed by project",
      "The provider's API keys",
    ]);
    const platformKey = within(report).getByRole("row", { name: /smarter_platform/ });
    expect(platformKey).toHaveTextContent("Yes, this platform's key");
    expect(within(report).getByRole("row", { name: /sk-\.\.\.c3d4/ })).not.toHaveTextContent("this platform's key");
  });

  it.each([
    {
      name: "what it billed beyond what Smarter recorded",
      billing: makeBilling(),
      note: "The provider billed $0.75 for these days, for its whole organization. This platform recorded $0.45. The other $0.30 is not in this report",
    },
    {
      name: "a bill that is still behind what Smarter recorded",
      billing: makeBilling({ billedCost: 0.4, unrecordedCost: -0.05 }),
      note: "The provider has billed $0.40 so far for these days. This platform recorded $0.45.",
    },
    {
      name: "which Secret to create to see the bill",
      billing: makeBilling({ status: "not_configured", fetchedAt: null }),
      note: "Create the Secret openai_admin_api_key",
    },
  ])("tells a superuser, in every usage report, $name", async ({ billing, note }) => {
    server.use(...usageHandlers(makeUsageReport({ scope: "all", providerName: "OpenAI", billing })));
    const user = openReportsTab();
    await chooseReport(user, /^Top 10/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Top 10" });
    expect(report).toHaveTextContent(note);
  });

  it("says nothing of the provider's bill to a user who isn't a superuser", async () => {
    server.use(...usageHandlers());
    const user = openReportsTab();
    await chooseReport(user, /^Top 10/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Top 10" });
    expect(report).not.toHaveTextContent(/billed/);
  });

  it("tells a superuser which Secret to create for the provider's billing", async () => {
    const billing = makeBilling({ status: "not_configured", fetchedAt: null, days: [], apiKeys: [] });
    server.use(...usageHandlers(makeUsageReport({ scope: "all", providerName: "OpenAI", billing })));
    const user = openReportsTab();
    await chooseReport(user, /^Provider billing/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Provider billing" });
    expect(within(report).getByRole("status")).toHaveTextContent(
      "Create the Secret openai_admin_api_key, with the provider's admin API key",
    );
    expect(within(report).getByRole("group", { name: "Recorded by Smarter" })).toHaveTextContent("$0.45");
    expect(within(report).queryByRole("group", { name: "Billed by the provider" })).not.toBeInTheDocument();
    expect(within(report).queryByRole("table")).not.toBeInTheDocument();
  });

  it("runs the usage by API key, with the user filter alone", async () => {
    const searches = recordingHandler();
    const user = openReportsTab();
    await chooseReport(user, /^Usage by API key/);
    expect(screen.queryByLabelText("Granularity")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("API key")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by API key" });
    const { start, end } = currentBillingPeriod();
    expect(searches.at(-1)).toBe(`?granularity=day&start=${start}&end=${end}`);
    expect(within(report).getByText("production_backend")).toBeInTheDocument();
  });

  it("goes back to the menu", async () => {
    server.use(...usageHandlers());
    const user = openReportsTab();
    await chooseReport(user, /^Usage by user/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by user" });
    expect(within(report).getByRole("button", { name: "Print" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All reports" }));
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Usage by user/ })).toBeInTheDocument();
  });

  it("offers the filters only the range's users and API keys", async () => {
    server.use(...usageHandlers(makeUsageReport({ users: [], apiKeys: [] })));
    const user = openReportsTab();
    await chooseReport(user, /^Usage by period/);
    expect(await screen.findByLabelText("User")).toBeInTheDocument();
    // the range has no keys: only "All API keys".
    expect(within(screen.getByLabelText("API key")).getAllByRole("option")).toHaveLength(1);
  });

  it("offers a user who sees only their own calls no report by user, and no user filter", async () => {
    server.use(...usageHandlers(ownUsageReport));
    const user = openReportsTab();
    const byUser = await screen.findByRole("button", { name: /^Usage by user/ });
    await vi.waitFor(() => expect(byUser).toBeDisabled());
    expect(byUser).toHaveTextContent("Only an account's admins see other users' calls.");
    await chooseReport(user, /^Usage by period/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by period" });
    expect(screen.queryByLabelText("User")).not.toBeInTheDocument();
    expect(within(report).getByText(/Your own calls only\./)).toBeInTheDocument();
  });

  it("says when a table has no rows", async () => {
    const empty = makeUsageReport({
      totals: { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0, unpricedRequests: 0 },
      users: [],
      apiKeys: [],
    });
    server.use(...usageHandlers(empty));
    const user = openReportsTab();
    await chooseReport(user, /^Usage by API key/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by API key" });
    expect(within(report).getByText("No calls in this range.")).toBeInTheDocument();
    expect(within(report).queryByText(/no LLM price/)).not.toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...usageErrorHandlers);
    const user = openReportsTab();
    await user.click(await screen.findByRole("button", { name: /^Usage by period/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The usage report failed: start must not be after end.");
  });
});
