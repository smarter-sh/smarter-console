import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import { sessionContext } from "../../mocks/example";
import { makeResourceSummary, resourceReportErrorHandlers } from "../../mocks/resourceReports";

import { lastUsed, ResourceSummary, ResourceSummaryButton, summaryTable } from "./ResourceSummary";

const SUMMARY_URL = "/api/web/mcpclient/reports/summary/";

/** The summary's api, which records the query strings that it is asked for. */
function summaryHandler(searches: string[] = []) {
  return http.get(SUMMARY_URL, ({ request }) => {
    searches.push(new URL(request.url).search);
    return HttpResponse.json(makeResourceSummary("mcpclient"));
  });
}

describe("summaryTable", () => {
  it("has a row per resource, its last use, and the totals", () => {
    const table = summaryTable(makeResourceSummary());
    expect(table.rows.map((row) => row[0].text)).toEqual(["support_bot", "sales_bot", "old_bot"]);
    expect(table.rows[2].at(-1)).toEqual({ text: "Never", csv: "" });
    expect(table.rows[0].at(-1)?.csv).toBe("2026-12-08T14:59:00Z");
    expect(table.totals?.[1].csv).toBe(40);
    expect(lastUsed(null)).toBe("Never");
  });

  it("opens a resource from its name, when it is told how", () => {
    const opened: string[] = [];
    const summary = makeResourceSummary();
    expect(summaryTable(summary).rows[0][0].onSelect).toBeUndefined();
    summaryTable(summary, (resourceId) => opened.push(resourceId)).rows[0][0].onSelect?.();
    expect(opened).toEqual([summary.resources[0].resourceId]);
  });
});

describe("ResourceSummary", () => {
  it("shows the kind's usage over the default range, then over the range chosen", async () => {
    const searches: string[] = [];
    server.use(summaryHandler(searches));
    const user = userEvent.setup();
    render(<ResourceSummary sessionContext={sessionContext} kind="mcpclient" title="MCPClient usage" />);

    const summary = await screen.findByRole("article", { name: "MCPClient usage" });
    expect(within(summary).getByText("2026-01-01 to 2026-12-11 (UTC)")).toBeInTheDocument();
    expect(within(summary).getByText(/1 of 3 unused in this range/)).toBeInTheDocument();
    expect(within(summary).getByRole("row", { name: /old_bot/ })).toHaveTextContent("Never");
    expect(within(summary).getByRole("link", { name: /Download Usage by resource as CSV/ })).toHaveAttribute(
      "download",
      "mcpclient-usage-summary-2026-01-01-2026-12-11.csv",
    );
    expect(searches).toEqual([""]);
    expect(screen.getByLabelText("From")).toHaveValue("2026-01-01");

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-06-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-06-30" } });
    await user.click(screen.getByRole("button", { name: "Run report" }));
    await screen.findByRole("article", { name: "MCPClient usage" });
    expect(searches.at(-1)).toBe("?start=2026-06-01&end=2026-06-30");
  });

  it("says when the user sees only their own requests", async () => {
    server.use(http.get(SUMMARY_URL, () => HttpResponse.json(makeResourceSummary("mcpclient", { scope: "own" }))));
    render(<ResourceSummary sessionContext={sessionContext} kind="mcpclient" title="MCPClient usage" />);
    expect(await screen.findByText(/Your own requests only\./)).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...resourceReportErrorHandlers("mcpclient"));
    render(<ResourceSummary sessionContext={sessionContext} kind="mcpclient" title="MCPClient usage" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
  });
});

describe("ResourceSummaryButton", () => {
  it("opens the summary in a dialog, which Enter in a date doesn't close, and closes it", async () => {
    server.use(summaryHandler());
    const user = userEvent.setup();
    render(<ResourceSummaryButton sessionContext={sessionContext} kind="mcpclient" title="MCPClient usage" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "MCPClient usage" }));
    const dialog = await screen.findByRole("dialog", { name: "MCPClient usage" });
    await within(dialog).findByRole("article", { name: "MCPClient usage" });
    await user.type(within(dialog).getByLabelText("From"), "{Enter}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(within(dialog).getAllByRole("button", { name: "Close" })[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
