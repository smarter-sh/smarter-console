import { footingProblems, tableCsv } from "@smarter/common/reports";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeErrors, makeFailedRequests, noErrorCounts, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, ERRORS_URL, errorsHandlers, FAILED_REQUESTS_URL, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { ErrorReports } from "./ErrorReports";
import { errorsUrl, failedRequestsUrl } from "./lib/api";
import {
  errorAccountsTable,
  errorCommandsTable,
  errorPeriods,
  errorPeriodsTable,
  errorRate,
  errorUsersTable,
  failedRequestsTable,
} from "./lib/errors";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

beforeEach(() => {
  server.use(...handlers());
});

describe("the errors' tables", () => {
  it("add up the errors, and show every request and the error rate in the totals", () => {
    const report = makeErrors();
    const tables = [
      errorPeriodsTable(report),
      errorCommandsTable(report),
      errorUsersTable(report),
      errorAccountsTable(report),
      failedRequestsTable(makeFailedRequests()),
    ];
    expect(footingProblems(tables)).toEqual([]);
    expect(tableCsv(errorUsersTable(report)).split("\n").at(-2)).toBe("total,20,4,2,8,6,200,0.1");
    expect(tableCsv(failedRequestsTable(makeFailedRequests())).split("\n").at(-2)).toBe("total,4,,,,,,,");
  });

  it("name the command, its statuses, and the requests of nobody", () => {
    const report = makeErrors();
    const rows = errorCommandsTable(report).rows.map((row) => row.slice(0, 3).map((cell) => cell.text));
    expect(rows).toEqual([
      ["apply", "Guardrail", "400 (8), 500 (6)"],
      ["(no command)", "", "401 (4)"],
      ["prompt", "LLMClient", "429 (2)"],
    ]);
    expect(errorUsersTable(report).rows[1][0].text).toBe("Not signed in or unknown");
    expect(errorAccountsTable(report).rows.map((row) => row[0].text)).toEqual([
      "Example University",
      "Not signed in or unknown",
    ]);
  });

  it("have no error rate without a request", () => {
    expect(errorRate(noErrorCounts)).toBeNull();
    expect(errorPeriodsTable(makeErrors()).rows[0].at(-1)?.text).toBe("—");
    expect(errorPeriods(makeErrors()).map((period) => period.errorRate)).toEqual([null, 0.1, 0.1]);
    expect(errorPeriodsTable(makeErrors({ granularity: "week" })).title).toBe("Errors by week");
  });

  it("show a dash for an error without a type or a message", () => {
    const [, crash, , limit] = failedRequestsTable(makeFailedRequests()).rows;
    expect(crash.slice(5, 8).map((cell) => cell.text)).toEqual(["500", "ValueError", "—"]);
    expect(crash[7].csv).toBe("");
    expect(limit.slice(4, 7).map((cell) => cell.text)).toEqual(["(deleted)", "429", "—"]);
  });
});

describe("the urls", () => {
  it("leave the defaults out", () => {
    expect(errorsUrl({ kind: "all", granularity: "day" })).toBe("/api/web/account/reports/errors/");
    expect(errorsUrl({ kind: "prompts", granularity: "week", start: "2026-12-01", end: "2026-12-11" })).toBe(
      "/api/web/account/reports/errors/?kind=prompts&granularity=week&start=2026-12-01&end=2026-12-11",
    );
    expect(failedRequestsUrl({ kind: "all", group: null })).toBe("/api/web/account/reports/failed-requests/");
    expect(
      failedRequestsUrl({ kind: "commands", group: "server", start: "2026-12-01", end: "2026-12-11", before: "1_a" }),
    ).toBe(
      "/api/web/account/reports/failed-requests/?kind=commands&group=server&start=2026-12-01&end=2026-12-11&before=1_a",
    );
  });
});

describe("ErrorReports", () => {
  it("shows a superuser the errors by command, user and account, and each request", async () => {
    render(<ErrorReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("article", { name: "Errors" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Errors" })).toHaveTextContent("20");
    expect(screen.getByRole("group", { name: "Error rate" })).toHaveTextContent("10%");
    expect(screen.getByRole("group", { name: "Server" })).toHaveTextContent("6");
    expect(screen.getByRole("figure", { name: "Errors per day" })).toBeInTheDocument();
    for (const title of ["Errors by command", "Errors by user", "Errors by account", "Errors by day"]) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
    // a message may be long, so it wraps.
    expect(await screen.findByText("spec.strategy is required")).toHaveClass("smarter-report-wraps");
  });

  it("loads more requests, and lists only those of a reason", async () => {
    const user = userEvent.setup();
    render(<ErrorReports sessionContext={sessionContext} />);
    await screen.findByText("spec.strategy is required");
    expect(screen.queryByText("Too many requests")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("Too many requests")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Reason"), "server");
    expect(await screen.findByText("1 request")).toBeInTheDocument();
    expect(screen.queryByText("Too many requests")).not.toBeInTheDocument();
  });

  it("asks both apis for the kind and the range", async () => {
    const reports: string[] = [];
    const pages: string[] = [];
    server.use(
      http.get(ERRORS_URL, ({ request }) => {
        reports.push(new URL(request.url).search);
        const kind = new URL(request.url).searchParams.get("kind") === "prompts" ? "prompts" : "all";
        return HttpResponse.json(makeErrors({ kind }));
      }),
      http.get(FAILED_REQUESTS_URL, ({ request }) => {
        pages.push(new URL(request.url).search);
        return HttpResponse.json({ scope: "all", requests: [], nextCursor: null });
      }),
    );
    const user = userEvent.setup();
    render(<ErrorReports sessionContext={sessionContext} />);
    await screen.findByRole("article");
    await user.selectOptions(screen.getByLabelText("Show"), "prompts");
    expect(await screen.findByRole("article", { name: "Errors of prompts" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-12-09" } });
    await vi.waitFor(() => expect(reports.at(-1)).toBe("?kind=prompts&start=2026-12-09"));
    // the list covers the report's own range, which the api resolved.
    await vi.waitFor(() => expect(pages.at(-1)).toBe("?kind=prompts&start=2026-12-09&end=2026-12-11"));
  });

  it("opens a user, from the users and from the requests", async () => {
    const onSelectUser = vi.fn();
    const user = userEvent.setup();
    render(<ErrorReports sessionContext={sessionContext} onSelectUser={onSelectUser} />);
    await screen.findByText("spec.strategy is required");
    const buttons = screen.getAllByRole("button", { name: "ada" });
    await user.click(buttons[0]);
    await user.click(buttons[buttons.length - 1]);
    expect(onSelectUser.mock.calls).toEqual([[7], [7]]);
  });

  it("shows a user only their own, and says that the journal is off", async () => {
    const empty = { totals: noErrorCounts, periods: [], commands: [], users: [], accounts: [] };
    server.use(...errorsHandlers(makeErrors({ scope: "own", journalEnabled: false, ...empty }), []));
    render(<ErrorReports sessionContext={sessionContext} />);
    const article = await screen.findByRole("article", { name: "Errors" });
    expect(screen.getByRole("status")).toHaveTextContent("Nothing new is counted here.");
    expect(within(article).getByText("You see only your own requests.")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Error rate" })).toHaveTextContent("—");
    expect(screen.queryByText("Errors by user")).not.toBeInTheDocument();
    expect(screen.queryByText("Errors by account")).not.toBeInTheDocument();
  });

  it("shows each api's error", async () => {
    server.use(...errorHandlers);
    const { unmount } = render(<ErrorReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
    unmount();
    server.use(
      http.get(FAILED_REQUESTS_URL, () => HttpResponse.json({ error: "Database busy" }, { status: 500 })),
      ...errorsHandlers(),
    );
    render(<ErrorReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Database busy")).toBeInTheDocument();
    expect(screen.getByText("Errors by command")).toBeInTheDocument();
  });
});
