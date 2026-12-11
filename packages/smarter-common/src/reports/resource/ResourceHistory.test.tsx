import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import { sessionContext } from "../../mocks/example";
import { makeHistoryEntry, makeHistoryPage, resourceReportErrorHandlers } from "../../mocks/resourceReports";

import { requestName, ResourceHistory } from "./ResourceHistory";

const HISTORY_URL = "/api/web/authtoken/reports/history/:keyId/";

/** An api of two pages, newest first; with errorsOnly, a page of the one request that failed. */
function historyHandler() {
  return http.get(HISTORY_URL, ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get("errorsOnly") === "true") {
      return HttpResponse.json(makeHistoryPage("apikey", 1, 4));
    }
    if (url.searchParams.get("before") === "page2") {
      return HttpResponse.json(makeHistoryPage("apikey", 2, 3));
    }
    return HttpResponse.json(makeHistoryPage("apikey", 3, 0, "page2"));
  });
}

function openHistory() {
  const user = userEvent.setup();
  render(<ResourceHistory sessionContext={sessionContext} kind="apikey" resourceId="4f1c2a9e" />);
  return user;
}

describe("ResourceHistory", () => {
  it("names a request by its command, what it was about, and what it was sent to", () => {
    expect(requestName(makeHistoryEntry(0))).toBe("prompt Chat → support_bot");
    expect(requestName(makeHistoryEntry(0, { targetName: "", thing: "LLMClient", command: "apply" }))).toBe(
      "apply LLMClient",
    );
  });

  it("shows the newest requests, and loads more", async () => {
    server.use(historyHandler());
    const user = openHistory();
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(1 + 3);
    expect(rows[1]).toHaveTextContent("production_backend");
    expect(rows[1]).toHaveTextContent("prompt Chat → support_bot");
    expect(rows[1]).toHaveTextContent("gpt-4o-mini");
    expect(rows[2]).toHaveTextContent("No API key");
    expect(screen.getByRole("status")).toHaveTextContent("3 requests shown");

    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("5 requests shown")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
    // the request that failed, which has no model.
    const failed = within(screen.getByRole("table")).getAllByRole("row")[5];
    expect(failed).toHaveTextContent("500");
    expect(failed).toHaveTextContent("—");
  });

  it("shows only the failed requests", async () => {
    server.use(historyHandler());
    const user = openHistory();
    await screen.findByRole("table");
    await user.click(screen.getByLabelText("Errors only"));
    expect(await screen.findByText("1 request shown")).toBeInTheDocument();
  });

  it("says when there are no requests, and when none failed", async () => {
    server.use(http.get(HISTORY_URL, () => HttpResponse.json(makeHistoryPage("apikey", 0))));
    const user = openHistory();
    expect(await screen.findByText("No requests yet.")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Errors only"));
    expect(await screen.findByText("No request has failed.")).toBeInTheDocument();
  });

  it("says when the user sees only their own requests, and refreshes", async () => {
    let calls = 0;
    server.use(
      http.get(HISTORY_URL, () => {
        calls++;
        return HttpResponse.json(makeHistoryPage("apikey", 1, 0, null, { scope: "own" }));
      }),
    );
    const user = openHistory();
    expect(await screen.findByText("Your own requests only.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    await screen.findByRole("table");
    expect(calls).toBeGreaterThanOrEqual(1);
  });

  it("shows the api's error", async () => {
    server.use(...resourceReportErrorHandlers("apikey"));
    openHistory();
    expect(await screen.findByRole("alert")).toHaveTextContent("The history failed: Database unavailable");
  });
});
