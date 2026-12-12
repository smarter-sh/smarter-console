import { footingProblems, tableCsv } from "@smarter/common/reports";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeCommandLatency, makeLatency, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, handlers, LATENCY_URL, latencyHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { LatencyReports } from "./LatencyReports";
import { latencyUrl } from "./lib/api";
import {
  latencyCommandsTable,
  latencyModelsTable,
  latencyPeriodsTable,
  latencyResourcesTable,
  resourceKindLabel,
  slowestTable,
} from "./lib/latency";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

beforeEach(() => {
  server.use(...handlers());
});

describe("the latency's tables", () => {
  it("add up the requests, and not the percentiles", () => {
    const prompts = makeLatency();
    const commands = makeCommandLatency();
    const tables = [
      latencyPeriodsTable(prompts),
      latencyResourcesTable(prompts),
      latencyModelsTable(prompts),
      slowestTable(prompts),
      latencyCommandsTable(commands),
      latencyResourcesTable(commands),
      slowestTable(commands),
    ];
    expect(footingProblems(tables)).toEqual([]);
    expect(tableCsv(latencyModelsTable(prompts)).split("\n").at(-2)).toBe("total,,100,2,5,1100,5500,9000");
  });

  it("name the resources, with a deleted one's kind", () => {
    const names = latencyResourcesTable(makeLatency()).rows.map((row) => [row[0].text, row[1].text]);
    expect(names).toEqual([
      ["stackademy_sql", "LLMClient"],
      ["classroom", "Proxy"],
      ["(deleted)", "LLMClient"],
    ]);
    expect(latencyResourcesTable(makeCommandLatency()).rows[0][0].text).toBe("(no resource)");
    expect(resourceKindLabel("budget")).toBe("budget");
  });

  it("show a time for the reader, and write it in milliseconds in the CSV", () => {
    const [failed, slowest] = slowestTable(makeLatency()).rows;
    expect(failed.slice(1).map((cell) => cell.text)).toEqual([
      "2 min 5 s",
      "stackademy_sql",
      "LLMClient",
      "(no model)",
      "(not signed in)",
      "504",
      "ffee0c2d…",
    ]);
    expect([slowest[1].text, slowest[1].csv, slowest[4].text]).toEqual(["9 s", 9000, "gpt-6-luna"]);
    expect(failed[7].csv).toBe("ffee0c2d9a8b4c5d6e7f");
    expect(slowestTable(makeCommandLatency()).rows[0][4].text).toBe("apply");
  });

  it("count the slowest requests, and name a command that has no name", () => {
    expect(tableCsv(slowestTable(makeLatency())).split("\n").at(-2)).toBe("total,,3,,,,,");
    const { totals } = makeCommandLatency();
    const unnamed = { ...makeCommandLatency(), commands: [{ ...totals, thing: "", command: "" }] };
    expect(latencyCommandsTable(unnamed).rows[0][0].text).toBe("(no command)");
  });

  it("show a dash for a period without requests", () => {
    const [empty] = latencyPeriodsTable(makeLatency()).rows;
    expect(empty.map((cell) => cell.text)).toEqual(["Dec 7, 2026", "0", "0", "0", "—", "—", "—"]);
    expect(latencyPeriodsTable(makeLatency({ granularity: "month" })).title).toBe("Latency by month");
  });
});

describe("latencyUrl", () => {
  it("leaves the defaults out", () => {
    expect(latencyUrl({ kind: "prompts", granularity: "day" })).toBe("/api/web/account/reports/latency/");
    expect(latencyUrl({ kind: "commands", granularity: "week", start: "2026-12-01", end: "2026-12-11" })).toBe(
      "/api/web/account/reports/latency/?kind=commands&granularity=week&start=2026-12-01&end=2026-12-11",
    );
  });
});

describe("LatencyReports", () => {
  it("shows the prompts, then the commands", async () => {
    const user = userEvent.setup();
    render(<LatencyReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("article", { name: "Latency of prompts" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Median" })).toHaveTextContent("1.1 s");
    expect(screen.getByRole("group", { name: "95th percentile" })).toHaveTextContent("5.5 s");
    expect(screen.getByText(/Untimed requests are from before/)).toBeInTheDocument();
    expect(screen.getByRole("figure", { name: "Median per day" })).toBeInTheDocument();
    expect(screen.getByText("Latency by model")).toBeInTheDocument();
    expect(screen.getByText("Slowest prompts")).toBeInTheDocument();
    expect(screen.queryByText("Latency by command")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Show"), "commands");
    expect(await screen.findByRole("article", { name: "Latency of commands" })).toBeInTheDocument();
    expect(screen.getByText("Latency by command")).toBeInTheDocument();
    expect(screen.queryByText("Latency by model")).not.toBeInTheDocument();
  });

  it("asks for a range, by month", async () => {
    const urls: string[] = [];
    server.use(
      http.get(LATENCY_URL, ({ request }) => {
        urls.push(new URL(request.url).search);
        return HttpResponse.json(makeLatency({ granularity: "month" }));
      }),
    );
    const user = userEvent.setup();
    render(<LatencyReports sessionContext={sessionContext} />);
    await screen.findByRole("article");
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-06-01" } });
    await user.selectOptions(screen.getByLabelText("Period"), "month");
    await vi.waitFor(() => expect(urls.at(-1)).toBe("?granularity=month&start=2026-06-01"));
  });

  it("says that the journal is off, and that a user sees only their own requests", async () => {
    const totals = { requests: 0, errors: 0, untimed: 0, medianMs: null, p95Ms: null, p99Ms: null };
    const empty = { periods: [], resources: [], models: [], slowest: [] };
    server.use(...latencyHandlers(makeLatency({ scope: "own", journalEnabled: false, totals, ...empty })));
    render(<LatencyReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("status")).toHaveTextContent("Nothing new is counted here.");
    expect(screen.getByRole("status")).not.toHaveTextContent("student");
    expect(screen.getByText("You see only your own requests.")).toBeInTheDocument();
    expect(screen.getByText("No timed requests in this range.")).toBeInTheDocument();
    expect(screen.queryByText(/Untimed requests are/)).not.toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<LatencyReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
