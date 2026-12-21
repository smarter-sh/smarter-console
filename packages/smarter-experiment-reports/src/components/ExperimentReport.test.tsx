import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { LLMCLIENT_ID, makeEmptyReport, makeUndecidedReport, sessionContext } from "@/mocks/fixtures";
import { experimentReportHandlers, failingHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { ExperimentReport } from "./ExperimentReport";

describe("ExperimentReport", () => {
  it("shows a split test's variants, its winner, and how to promote it", async () => {
    server.use(...experimentReportHandlers());
    render(<ExperimentReport sessionContext={sessionContext} llmclientId={LLMCLIENT_ID} />);
    const report = within(await screen.findByRole("article", { name: "models" }));
    expect(report.getByText("Split test, running")).toBeInTheDocument();
    expect(report.getByText("Variant b did better than the control (p = < 0.0001).")).toBeInTheDocument();
    expect(report.getByLabelText("The winner's settings")).toHaveTextContent("defaultModel: gpt-4o");
    expect(report.getByText("a (control)")).toBeInTheDocument();
    expect(report.getByText("Better")).toBeInTheDocument();
    expect(report.getByText("Too few to tell")).toBeInTheDocument();
    expect(report.getByText("69.2%")).toBeInTheDocument();
    expect(report.getByRole("columnheader", { name: "No opinion" })).toBeInTheDocument();
    expect(report.getByText("+0.46")).toBeInTheDocument();
    expect(report.getByText("-0.29")).toBeInTheDocument();
  });

  it("shows another experiment, side by side", async () => {
    const user = userEvent.setup();
    server.use(...experimentReportHandlers());
    render(<ExperimentReport sessionContext={sessionContext} llmclientId={LLMCLIENT_ID} />);
    await user.selectOptions(await screen.findByLabelText("Experiment"), "brevity");
    const report = within(await screen.findByRole("article", { name: "brevity" }));
    expect(report.getByText("Side by side test, no longer running")).toBeInTheDocument();
    expect(report.getByRole("columnheader", { name: "Picked the variant" })).toBeInTheDocument();
    expect(report.getByRole("columnheader", { name: "No opinion" })).toBeInTheDocument();
    expect(report.queryByLabelText("The winner's settings")).not.toBeInTheDocument();
  });

  it("downloads the experiment as CSV", async () => {
    server.use(...experimentReportHandlers());
    render(<ExperimentReport sessionContext={sessionContext} llmclientId={LLMCLIENT_ID} />);
    const link = await screen.findByRole("link", { name: "Download the experiment as CSV" });
    expect(link).toHaveAttribute("href", `/api/web/llmclient/experiments/csv/${LLMCLIENT_ID}/`);
  });

  it("says when no variant has won yet", async () => {
    server.use(...experimentReportHandlers(makeUndecidedReport()));
    render(<ExperimentReport sessionContext={sessionContext} llmclientId={LLMCLIENT_ID} />);
    expect(
      await screen.findByText("No variant has done significantly better than the control yet."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Experiment")).not.toBeInTheDocument();
  });

  it("says when the LLMClient never ran an A/B test", async () => {
    server.use(...experimentReportHandlers(makeEmptyReport()));
    render(<ExperimentReport sessionContext={sessionContext} llmclientId={LLMCLIENT_ID} />);
    expect(await screen.findByText(/This LLMClient has never run an A\/B test/)).toBeInTheDocument();
  });

  it("shows the server's error", async () => {
    server.use(...failingHandlers);
    render(<ExperimentReport sessionContext={sessionContext} llmclientId={LLMCLIENT_ID} />);
    expect(await screen.findByText(/LLMClient 7 not found/)).toBeInTheDocument();
  });
});
