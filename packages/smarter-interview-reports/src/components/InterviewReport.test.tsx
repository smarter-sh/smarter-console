import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { INTERVIEW_ID, makeQuizReport, sessionContext } from "@/mocks/fixtures";
import { failingHandlers, interviewReportHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { InterviewReport } from "./InterviewReport";

describe("InterviewReport", () => {
  it("shows what an order's runs add up to, each step's answers, and the runs", async () => {
    server.use(...interviewReportHandlers());
    render(<InterviewReport sessionContext={sessionContext} interviewId={INTERVIEW_ID} />);
    const report = within(await screen.findByRole("article", { name: "pizza_order" }));
    expect(report.getByRole("group", { name: "Started" })).toHaveTextContent("3");
    expect(report.getByRole("group", { name: "Orders" })).toHaveTextContent("2");
    expect(report.getByRole("group", { name: "Ordered" })).toHaveTextContent("39");
    expect(report.getByRole("heading", { name: "Items ordered" })).toBeInTheDocument();
    expect(report.getByRole("heading", { name: "Which pizzas would you like? (2 answers)" })).toBeInTheDocument();
    expect(report.getByText("Written answers")).toBeInTheDocument();
    const runs = within(screen.getByRole("region", { name: "Runs" }));
    expect(await runs.findByText("1 Example Street")).toBeInTheDocument();
    expect(runs.getByText("No answers until the run ends.")).toBeInTheDocument();
    expect(runs.getByText("In progress")).toBeInTheDocument();
  });

  it("downloads the runs as CSV", async () => {
    server.use(...interviewReportHandlers());
    render(<InterviewReport sessionContext={sessionContext} interviewId={INTERVIEW_ID} />);
    const link = await screen.findByRole("link", { name: "Download the runs as CSV" });
    expect(link).toHaveAttribute("href", `/api/web/interview/reports/csv/${INTERVIEW_ID}/`);
  });

  it("shows more runs", async () => {
    const user = userEvent.setup();
    server.use(...interviewReportHandlers());
    render(<InterviewReport sessionContext={sessionContext} interviewId={INTERVIEW_ID} />);
    const runs = within(await screen.findByRole("region", { name: "Runs" }));
    await user.click(await runs.findByRole("button", { name: "Show more" }));
    expect(await runs.findAllByText("1 Example Street")).toHaveLength(2);
    expect(runs.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });

  it("shows a quiz's scores", async () => {
    server.use(...interviewReportHandlers(makeQuizReport()));
    render(<InterviewReport sessionContext={sessionContext} interviewId={INTERVIEW_ID} />);
    const report = within(await screen.findByRole("article", { name: "python_basics" }));
    expect(report.getByRole("group", { name: "Passed" })).toHaveTextContent("3");
    expect(report.getByRole("group", { name: "Timed out" })).toHaveTextContent("1");
    expect(report.getByRole("group", { name: "Average score" })).toHaveTextContent("68.8");
  });

  it("shows the server's error", async () => {
    server.use(...failingHandlers);
    render(<InterviewReport sessionContext={sessionContext} interviewId={INTERVIEW_ID} />);
    expect(await screen.findByText(/Interview 12 not found/)).toBeInTheDocument();
  });
});
