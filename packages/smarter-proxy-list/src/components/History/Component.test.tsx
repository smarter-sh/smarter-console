import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { makeHistoryPage, makeObject, sessionContext } from "@/mocks/fixtures";
import { HISTORY_URL, historyHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import History from "@/components/History/Component";
import { formatElapsed } from "@/components/History/format";
import { historyUrl } from "@/components/History/api";

function openHistoryTab() {
  const user = userEvent.setup();
  render(<History sessionContext={sessionContext} object={makeObject(1)} onRequery={() => {}} />);
  return user;
}

describe("History", () => {
  it("asks for a page, after a cursor, of errors only", () => {
    expect(historyUrl(3, null, false)).toBe("/api/web/proxy/reports/history/3/?limit=50");
    expect(historyUrl(3, "123_4", true)).toBe(
      "/api/web/proxy/reports/history/3/?limit=50&before=123_4&errorsOnly=true",
    );
  });

  it("formats how long a request took", () => {
    expect(formatElapsed(850)).toBe("850 ms");
    expect(formatElapsed(2400)).toBe("2.4 s");
  });

  it("shows the newest requests, and loads more", async () => {
    server.use(...historyHandlers());
    const user = openHistoryTab();
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(1 + 3);
    expect(rows[1]).toHaveTextContent("production_backend");
    expect(rows[1]).toHaveTextContent("POST chat/completions");
    expect(rows[1]).toHaveTextContent("2.4 s");
    expect(rows[2]).toHaveTextContent("429");
    expect(rows[2]).toHaveTextContent("No API key");
    expect(screen.getByRole("status")).toHaveTextContent("3 requests shown");

    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("5 requests shown")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(1 + 5);
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("shows only the failed requests", async () => {
    server.use(...historyHandlers());
    const user = openHistoryTab();
    await screen.findByRole("table");
    await user.click(screen.getByLabelText("Errors only"));
    expect(await screen.findByText("1 request shown")).toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveTextContent("429");
  });

  it("says when there are no requests, and when none failed", async () => {
    server.use(...historyHandlers([makeHistoryPage(0, 0, null), makeHistoryPage(0, 0, null)]));
    const user = openHistoryTab();
    expect(await screen.findByText("No requests through this Proxy yet.")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Errors only"));
    expect(await screen.findByText("No request through this Proxy has failed.")).toBeInTheDocument();
  });

  it("says when the user sees only their own requests, and refreshes", async () => {
    let calls = 0;
    server.use(
      http.get(HISTORY_URL, () => {
        calls++;
        return HttpResponse.json({ ...makeHistoryPage(0, 1, null), scope: "own" });
      }),
    );
    const user = openHistoryTab();
    expect(await screen.findByText("Your own requests only.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    await screen.findByRole("table");
    expect(calls).toBeGreaterThanOrEqual(2);
  });

  it("shows the api's error", async () => {
    server.use(http.get(HISTORY_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })));
    openHistoryTab();
    expect(await screen.findByRole("alert")).toHaveTextContent("The history failed: Database unavailable");
  });
});
