import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeExampleReport, type ExampleReport } from "../mocks/reports";

import { PeriodChart, PeriodTrend } from "./charts";
import * as print from "./print";
import {
  currentBillingPeriod,
  dayRows,
  breakdownTable,
  integerCell,
  type ReportDefinition,
  type UsageQuery,
} from "./reports";
import { ReportTables, StatSummary } from "./tables";
import { UsageReports } from "./UsageReports";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

type Metric = "cost" | "requests";

const METRICS: { value: Metric; label: string }[] = [
  { value: "cost", label: "Cost" },
  { value: "requests", label: "Requests" },
];

const REPORTS: ReportDefinition[] = [
  {
    kind: "period",
    name: "Usage by period",
    description: "Per period.",
    takesGranularity: true,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
  },
  {
    kind: "top10",
    name: "Top 10",
    description: "The top ten.",
    takesGranularity: false,
    takesUser: true,
    takesApiKey: true,
    takesRanking: true,
  },
  {
    kind: "user",
    name: "Usage by user",
    description: "Per user.",
    takesGranularity: false,
    takesUser: false,
    takesApiKey: false,
    takesRanking: false,
  },
  {
    kind: "secret",
    name: "Secret report",
    description: "Only for some.",
    takesGranularity: false,
    takesUser: false,
    takesApiKey: false,
    takesRanking: false,
  },
];

/**
 * Renders the tab, whose api answers the report and keeps the queries it was asked for, or fails with an error.
 */
function renderReports(report: ExampleReport = makeExampleReport(), failure: string | null = null) {
  const queries: UsageQuery[] = [];
  const user = userEvent.setup();
  render(
    <UsageReports<ReportDefinition, Metric, ExampleReport>
      queryKey={["smarter-test-usage", Math.random()]}
      fetchReport={async (query) => {
        queries.push(query);
        if (failure) throw new Error(failure);
        return report;
      }}
      reports={REPORTS}
      rankingMetrics={METRICS}
      whyNot={(definition, scope) => (definition.kind === "user" && scope === "own" ? "Admins only." : null)}
      isOffered={(definition, answer) => definition.kind !== "secret" || answer?.scope === "all"}
      resourceName={(answer) => answer.name}
      subject={(answer, range) => `Example ${answer.name} · ${range}`}
      ownScopeNote="Your own usage only."
      renderBody={({ kind, report: answer, rankBy }) => (
        <>
          <StatSummary stats={[{ value: String(answer.totals.requests), label: "Requests" }]} />
          <p>{`Ranked by ${rankBy}`}</p>
          {kind === "period" && <PeriodTrend periods={answer.periods} granularity="day" metrics={METRICS} />}
          {kind === "user" && (
            <PeriodChart periods={answer.periods} granularity="day" metric="requests" metrics={METRICS} />
          )}
          <ReportTables
            tables={[
              breakdownTable(
                "By day",
                "by-day",
                "Day",
                dayRows(answer.periods, "day"),
                answer.totals,
                {
                  columns: [{ header: "Requests", csvHeader: "requests", numeric: true }],
                  cells: (usage) => [integerCell(usage.requests)],
                },
                "No usage.",
              ),
              breakdownTable(
                "Empty",
                "empty",
                "Day",
                [],
                answer.totals,
                {
                  columns: [{ header: "Requests", csvHeader: "requests", numeric: true }],
                  cells: (usage) => [integerCell(usage.requests)],
                },
                "No usage.",
              ),
            ]}
            resourceName={answer.name}
            report={answer}
          />
        </>
      )}
    />,
  );
  return { user, queries };
}

/** Chooses a report of the menu, once the range has loaded. */
async function chooseReport(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const choice = await screen.findByRole("button", { name });
  await vi.waitFor(() => expect(choice).toBeEnabled());
  await user.click(choice);
}

describe("UsageReports", () => {
  it("offers its reports, without those that aren't offered, and disables those that the user may not run", async () => {
    renderReports(makeExampleReport({ scope: "own" }));
    expect(await screen.findByRole("button", { name: /^Usage by period/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Secret report/ })).not.toBeInTheDocument();
    const byUser = screen.getByRole("button", { name: /^Usage by user/ });
    await vi.waitFor(() => expect(byUser).toBeDisabled());
    expect(byUser).toHaveTextContent("Admins only.");
  });

  it("lists a report once the range's report says that it is offered", async () => {
    renderReports(makeExampleReport({ scope: "all" }));
    expect(await screen.findByRole("button", { name: /^Secret report/ })).toBeInTheDocument();
  });

  it("runs a report with its parameters, as a document with its tables", async () => {
    const { user, queries } = renderReports();
    await chooseReport(user, /^Usage by period/);
    const period = currentBillingPeriod();
    expect(await screen.findByLabelText("From")).toHaveValue(period.start);
    expect(screen.getByLabelText("To")).toHaveValue(period.end);
    await user.selectOptions(screen.getByLabelText("Granularity"), "week");
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-30" } });
    await user.selectOptions(screen.getByLabelText("User"), "8");
    await user.selectOptions(screen.getByLabelText("API key"), "none");
    await user.click(screen.getByRole("button", { name: "Run report" }));

    const report = await screen.findByRole("article", { name: "Usage by period" });
    expect(queries.at(-1)).toEqual({
      granularity: "week",
      start: "2026-11-01",
      end: "2026-11-30",
      user: 8,
      apiKey: "none",
    });
    expect(within(report).getByText(/Example first_example · 2026-12-02 to 2026-12-08 \(UTC\)/)).toBeInTheDocument();
    expect(within(report).getByRole("group", { name: "Requests" })).toHaveTextContent("30");
    expect(within(report).getByRole("figure", { name: "Cost per day" })).toBeInTheDocument();
    await user.selectOptions(within(report).getByLabelText("Chart"), "requests");
    expect(within(report).getByRole("figure", { name: "Requests per day" })).toBeInTheDocument();
    const download = within(report).getByRole("link", { name: "Download By day as CSV" });
    expect(download).toHaveAttribute("download", "first_example-by-day-2026-12-02-2026-12-08.csv");
    expect(decodeURIComponent(download.getAttribute("href") ?? "")).toContain("total,30");
    const rows = within(within(report).getByRole("table")).getAllByRole("row");
    expect(rows.at(-1)).toHaveTextContent(/Total\s*30/);
    expect(within(report).getByText("No usage.")).toBeInTheDocument();

    // clearing the range asks for the api's default.
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "" } });
    await user.selectOptions(screen.getByLabelText("User"), "");
    await user.selectOptions(screen.getByLabelText("API key"), "");
    await user.click(screen.getByRole("button", { name: "Run report" }));
    await vi.waitFor(() =>
      expect(queries.at(-1)).toEqual({ granularity: "week", start: null, end: null, user: null, apiKey: null }),
    );
  });

  it("ranks by the chosen metric, and names the report's filters", async () => {
    const { user } = renderReports(makeExampleReport({ user: 8, apiKey: "none" }));
    await chooseReport(user, /^Top 10/);
    expect(screen.queryByLabelText("Granularity")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Rank by"), "requests");
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Top 10" });
    expect(within(report).getByText("Ranked by requests")).toBeInTheDocument();
    expect(within(report).getByText(/User: staff · API key: No API key/)).toBeInTheDocument();
  });

  it("says when the user sees their own usage only, without a user filter", async () => {
    const { user } = renderReports(makeExampleReport({ scope: "own" }));
    await chooseReport(user, /^Usage by period/);
    expect(screen.queryByLabelText("User")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by period" });
    expect(within(report).getByText(/Your own usage only\./)).toBeInTheDocument();
  });

  it("charts one metric of a report", async () => {
    const { user } = renderReports();
    await chooseReport(user, /^Usage by user/);
    expect(screen.queryByLabelText("API key")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by user" });
    expect(within(report).getByRole("figure", { name: "Requests per day" })).toBeInTheDocument();
  });

  it("prints the report alone, and goes back to the menu", async () => {
    const printElement = vi.spyOn(print, "printElement").mockImplementation(() => {});
    const { user } = renderReports();
    await chooseReport(user, /^Usage by user/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Usage by user" });
    await user.click(within(report).getByRole("button", { name: "Print" }));
    expect(printElement).toHaveBeenCalledWith(report, "first_example — Usage by user, 2026-12-02 – 2026-12-08");

    await user.click(screen.getByRole("button", { name: "All reports" }));
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Usage by user/ })).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    const { user } = renderReports(makeExampleReport(), "start must not be after end.");
    await user.click(await screen.findByRole("button", { name: /^Usage by period/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The usage report failed: start must not be after end.");
  });
});
