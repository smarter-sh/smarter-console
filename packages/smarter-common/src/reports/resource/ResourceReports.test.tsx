import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@test/server";

import { sessionContext } from "../../mocks/example";
import {
  makeOwnResourceUsageReport,
  makeResourceUsageReport,
  resourceReportErrorHandlers,
  resourceReportHandlers,
} from "../../mocks/resourceReports";

import type { ResourceReportKind } from "./api";
import { ResourceReports } from "./ResourceReports";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

/** Renders the tab of a resource, and records the urls that it asks for. */
function renderReports(kind: ResourceReportKind = "llmclient", resourceId = "12") {
  const urls: string[] = [];
  server.events.on("request:start", ({ request }) => {
    const url = new URL(request.url);
    urls.push(url.pathname + url.search);
  });
  const user = userEvent.setup();
  render(<ResourceReports sessionContext={sessionContext} kind={kind} resourceId={resourceId} />);
  return { user, urls };
}

/** Chooses a report of the menu, once the range has loaded. */
async function chooseReport(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const choice = await screen.findByRole("button", { name });
  await vi.waitFor(() => expect(choice).toBeEnabled());
  await user.click(choice);
}

describe("ResourceReports", () => {
  it("lists the breakdowns that apply to the resource's kind", async () => {
    server.use(...resourceReportHandlers("llmclient"));
    renderReports();
    expect(await screen.findByRole("button", { name: /^Usage by tool/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Requests by command/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Usage by period/ })).toBeInTheDocument();
  });

  it("lists no breakdown that doesn't apply, e.g. by tool for a tool", async () => {
    server.use(...resourceReportHandlers("llmtool"));
    renderReports("llmtool", "5");
    expect(await screen.findByRole("button", { name: /^Usage by source/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Usage by tool/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Requests by command/ })).not.toBeInTheDocument();
  });

  it("runs usage by period from the kind's api, with the totals, a chart and the table", async () => {
    server.use(...resourceReportHandlers("extension"));
    const { user, urls } = renderReports("extension", "weather");
    await chooseReport(user, /^Usage by period/);
    await user.click(screen.getByRole("button", { name: "Run report" }));

    const report = await screen.findByRole("article", { name: "Usage by period" });
    expect(urls.every((url) => url.startsWith("/api/web/llmtool/reports/extensions/usage/weather/"))).toBe(true);
    expect(within(report).getByText(/support_bot · /)).toBeInTheDocument();
    expect(within(report).getByRole("group", { name: "Requests" })).toHaveTextContent("30");
    expect(within(report).getByRole("group", { name: "Errors" })).toHaveTextContent("3");
    expect(within(report).getByText(/2 calls used models that have no LLM price/)).toBeInTheDocument();
    expect(within(report).getByRole("figure", { name: "Cost per day" })).toBeInTheDocument();
    // the document's title, and its table's.
    expect(within(report).getAllByRole("heading", { name: "Usage by period" })).toHaveLength(2);
  });

  it("runs the Top 10 by the metric chosen", async () => {
    server.use(...resourceReportHandlers("llmclient"));
    const { user } = renderReports();
    await chooseReport(user, /^Top 10/);
    await user.selectOptions(screen.getByLabelText("Rank by"), "calls");
    await user.click(screen.getByRole("button", { name: "Run report" }));
    const report = await screen.findByRole("article", { name: "Top 10" });
    expect(within(report).getByRole("heading", { name: "Top 10 tools by calls" })).toBeInTheDocument();
  });

  it("disables the reports by user and account for a user who sees only their own requests", async () => {
    server.use(...resourceReportHandlers("llmclient", makeOwnResourceUsageReport("llmclient")));
    renderReports();
    const byUser = await screen.findByRole("button", { name: /^Usage by user/ });
    await vi.waitFor(() => expect(byUser).toBeDisabled());
    expect(byUser).toHaveTextContent("Only an account's admins see other users' requests.");
    expect(screen.getByRole("button", { name: /^Usage by account/ })).toBeDisabled();
  });

  it("says when a call's model has no price only if one hasn't", async () => {
    const report = makeResourceUsageReport("mcpclient");
    report.totals.unpricedCalls = 0;
    server.use(...resourceReportHandlers("mcpclient", report));
    const { user } = renderReports("mcpclient", "6");
    await chooseReport(user, /^Usage by model/);
    await user.click(screen.getByRole("button", { name: "Run report" }));
    await screen.findByRole("article", { name: "Usage by model" });
    expect(screen.queryByText(/no LLM price/)).not.toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...resourceReportErrorHandlers("llmclient"));
    const { user } = renderReports();
    await user.click(await screen.findByRole("button", { name: /^Usage by period/ }));
    await user.click(screen.getByRole("button", { name: "Run report" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
  });

  it("answers 404 for a resource that the user may not read", async () => {
    server.use(
      http.get("/api/web/llmclient/reports/usage/:id/", () =>
        HttpResponse.json({ error: "LLMClient 99 not found." }, { status: 404 }),
      ),
    );
    const { user } = renderReports("llmclient", "99");
    await user.click(await screen.findByRole("button", { name: /^Usage by period/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("LLMClient 99 not found.");
  });
});
