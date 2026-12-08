import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { makeObject, makeUsageReport, ownUsageReport, sessionContext } from "@/mocks/fixtures";
import { USAGE_URL, usageErrorHandlers, usageHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import Usage from "@/components/Usage/Component";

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

function renderUsage() {
  return render(<Usage sessionContext={sessionContext} object={makeObject(1)} onRequery={() => {}} />);
}

describe("Usage", () => {
  it("shows the range's totals, its trend, a row per period and the breakdowns", async () => {
    server.use(...usageHandlers());
    renderUsage();
    expect(await screen.findByRole("group", { name: "Requests" })).toHaveTextContent("30");
    expect(screen.getByRole("group", { name: "Tokens" })).toHaveTextContent("4.5K");
    expect(screen.getByRole("group", { name: "Cost" })).toHaveTextContent("$0.45");
    expect(screen.getByRole("group", { name: "Error rate" })).toHaveTextContent("3.3%");

    expect(screen.getByRole("figure", { name: "Cost per day" })).toBeInTheDocument();
    // the y axis's ticks are costs.
    expect(screen.getAllByText(/^\$0\.\d\d$/).length).toBeGreaterThan(0);

    const tables = screen.getAllByRole("table");
    const detail = within(tables[0]);
    // newest first, then the totals.
    const rows = detail.getAllByRole("row");
    expect(rows[1]).toHaveTextContent("Dec 8, 2026");
    expect(rows[rows.length - 1]).toHaveTextContent(/Total\s*30\s*1\s*3,000\s*1,500\s*4,500\s*\$0\.45/);
    const download = screen.getByRole("link", { name: "Download CSV" });
    expect(download).toHaveAttribute("download", "first_example-usage-day-2026-12-02-2026-12-08.csv");
    expect(decodeURIComponent(download.getAttribute("href") ?? "")).toContain("2026-12-08,2026-12-08,8,0");

    expect(screen.getByRole("heading", { name: "By user" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "staff" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "By API key" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "production_backend" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No API key" })).toBeInTheDocument();

    // the range's default, from the report.
    expect(screen.getByLabelText("From")).toHaveValue("2026-12-02");
    expect(screen.getByLabelText("To")).toHaveValue("2026-12-08");
  });

  it("asks for the granularity, range and metric chosen", async () => {
    const searches = recordingHandler();
    const user = userEvent.setup();
    renderUsage();
    await screen.findByRole("group", { name: "Requests" });
    expect(searches).toEqual(["?granularity=day"]);

    await user.selectOptions(screen.getByLabelText("Show"), "totalTokens");
    expect(screen.getByRole("figure", { name: "Tokens per day" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-01" } });
    await vi.waitFor(() => expect(searches).toContain("?granularity=day&start=2026-11-01"));

    // another granularity starts from its own default range.
    await user.selectOptions(screen.getByLabelText("Granularity"), "month");
    await vi.waitFor(() => expect(searches.at(-1)).toBe("?granularity=month"));
  });

  it("filters by a user or an API key, from the controls or the breakdowns", async () => {
    const searches = recordingHandler();
    const user = userEvent.setup();
    renderUsage();
    await screen.findByRole("group", { name: "Requests" });

    await user.click(screen.getByRole("button", { name: "staff" }));
    await vi.waitFor(() => expect(searches.at(-1)).toBe("?granularity=day&user=8"));
    expect(screen.getByLabelText("User")).toHaveValue("8");

    await user.click(screen.getByRole("button", { name: "No API key" }));
    await vi.waitFor(() => expect(searches.at(-1)).toBe("?granularity=day&user=8&apiKey=none"));

    await user.selectOptions(screen.getByLabelText("User"), "");
    await user.selectOptions(screen.getByLabelText("API key"), "4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b");
    await vi.waitFor(() =>
      expect(searches.at(-1)).toBe("?granularity=day&apiKey=4f1c2a9e-0d8b-4a57-9b1e-2c3d4e5f6a7b"),
    );
  });

  it("keeps a chosen filter that the report no longer lists", async () => {
    const searches: string[] = [];
    server.use(
      http.get(USAGE_URL, ({ request }) => {
        const search = new URL(request.url).search;
        searches.push(search);
        // filtered by user 8, the range has no requests.
        if (search.includes("user=8")) return HttpResponse.json(makeUsageReport({ users: [], apiKeys: [] }));
        return HttpResponse.json(makeUsageReport());
      }),
    );
    const user = userEvent.setup();
    renderUsage();
    await user.click(await screen.findByRole("button", { name: "staff" }));
    await vi.waitFor(() => expect(screen.getAllByText("No requests in this range.")).toHaveLength(2));
    const select = screen.getByLabelText("User");
    expect(select).toHaveValue("8");
    expect(within(select).getByRole("option", { name: "User 8" })).toBeInTheDocument();
  });

  it("shows a user's own usage, without the breakdown by user", async () => {
    server.use(...usageHandlers(ownUsageReport));
    renderUsage();
    expect(await screen.findByText("Your own requests through this Proxy.")).toBeInTheDocument();
    expect(screen.queryByLabelText("User")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "By user" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "By API key" })).toBeInTheDocument();
  });

  it("names deleted users and keys, which can't filter the report", async () => {
    const report = makeUsageReport({
      users: [{ ...makeUsageReport().users[0], userProfileId: null, username: "" }],
      apiKeys: [{ ...makeUsageReport().apiKeys[0], name: "" }],
    });
    server.use(...usageHandlers(report));
    renderUsage();
    expect(await screen.findByText("(deleted user)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "(deleted user)" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "(deleted key)" })).toBeInTheDocument();
  });

  it("says when there were no requests, and names an error rate without requests", async () => {
    const empty = makeUsageReport({
      totals: { requests: 0, errors: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, cost: 0 },
      periods: makeUsageReport().periods.map((period) => ({ ...period, requests: 0, errors: 0, cost: 0 })),
      users: [],
      apiKeys: [],
    });
    server.use(...usageHandlers(empty));
    renderUsage();
    expect(await screen.findByRole("group", { name: "Error rate" })).toHaveTextContent("–");
    expect(screen.getAllByText("No requests in this range.")).toHaveLength(3);
  });

  it("shows the api's error", async () => {
    server.use(...usageErrorHandlers);
    renderUsage();
    expect(await screen.findByRole("alert")).toHaveTextContent("The usage report failed: start must not be after end.");
  });
});
