import { footingProblems, tableCsv } from "@smarter/common/reports";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeLLMHostsReport, sessionContext } from "@/mocks/fixtures";
import { reportErrorHandlers, reportHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { llmHostsReportUrl } from "./lib/api";
import { activityTable, computesTable, costPeriodsTable, eventsTable, hostsTable } from "./lib/reports";
import { LLMHostReports } from "./LLMHostReports";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("the report's tables", () => {
  it("foot", () => {
    const report = makeLLMHostsReport();
    const tables = [
      hostsTable(report),
      activityTable(report),
      computesTable(report),
      costPeriodsTable(report),
      eventsTable(report),
    ];
    expect(footingProblems(tables)).toEqual([]);
  });

  it("leave blank what an LLMHost that was never launched doesn't have", () => {
    const [, , never] = hostsTable(makeLLMHostsReport()).rows;
    expect(never.map((cell) => cell.text)).toEqual([
      "in_use_example",
      "Inactive",
      "0 of 1",
      "0",
      "—",
      "—",
      "—",
      "—",
      "vllm",
      "—",
      "—",
      "admin",
      "Acme Corp",
    ]);
  });

  it("shorten a model's url to its last part, and keep it whole in the CSV", () => {
    const report = makeLLMHostsReport();
    const [host] = report.llmhosts;
    const url = "s3://example-models/llama/llama-3.2-3b-instruct.gguf";
    const table = hostsTable({ ...report, llmhosts: [{ ...host, model: url }] });
    const column = table.columns.findIndex((item) => item.csvHeader === "model");
    expect(table.rows[0][column]).toEqual({ text: "llama-3.2-3b-instruct.gguf", csv: url });
  });

  it("show a compute without a price, and the events of a deleted LLMHost", () => {
    const report = makeLLMHostsReport();
    expect(computesTable(report).rows.map((row) => row[3].text)).toEqual(["$0.98", "—"]);
    expect(computesTable(report).rows[0][2].text).toBe("1 of at most 2");
    const events = eventsTable(report);
    expect(events.rows.map((row) => row[1].text)).toEqual(["second_example", "old_example (deleted)"]);
    expect(events.totals?.[1].text).toBe("2 of 7");
    expect(tableCsv(events)).toContain("old_example,destroyed,inactive,");
  });
});

describe("LLMHostReports", () => {
  it("shows the LLMHosts, their computes and their events", async () => {
    server.use(...reportHandlers());
    render(<LLMHostReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("article", { name: "LLMHosts" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "In error" })).toHaveTextContent("1");
    expect(screen.getByRole("group", { name: "Compute cost" })).toHaveTextContent("$74.80");
    expect(screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual([
      "LLMHosts now",
      "Computes",
      "Activity in the range",
      "Compute cost by period",
      "Events",
    ]);
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
    expect(screen.queryByText("You see only your own LLMHosts.")).not.toBeInTheDocument();
  });

  it("asks for the range and its periods", async () => {
    const searches: string[] = [];
    server.events.removeAllListeners();
    server.events.on("request:start", ({ request }) => searches.push(new URL(request.url).search));
    server.use(...reportHandlers(makeLLMHostsReport({ scope: "own" })));
    const user = userEvent.setup();
    render(<LLMHostReports sessionContext={sessionContext} />);
    expect(await screen.findByText("You see only your own LLMHosts.")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Period"), "month");
    await user.type(screen.getByLabelText("From"), "2026-10-01");
    await user.type(screen.getByLabelText("To"), "2026-12-31");
    await vi.waitFor(() => expect(searches.at(-1)).toBe("?granularity=month&start=2026-10-01&end=2026-12-31"));
    expect(llmHostsReportUrl({})).toBe("/api/web/llmhost/reports/summary/");
  });

  it("shows the api's error", async () => {
    server.use(...reportErrorHandlers);
    render(<LLMHostReports sessionContext={sessionContext} />);
    expect(await screen.findByText("start must not be after end.")).toBeInTheDocument();
  });
});
