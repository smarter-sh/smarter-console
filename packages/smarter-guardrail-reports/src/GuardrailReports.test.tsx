import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GuardrailReports } from "@/GuardrailReports";
import { emptySummary, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, eventsHandlers, handlers, summaryHandlers } from "@/mocks/handlers";
import { recordRequestPaths } from "@test/resourceReports";
import { server } from "@test/server";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("the summary", () => {
  it("has a row per guardrail, the quiet and the deleted ones too, and foots", async () => {
    server.use(...handlers());
    render(<GuardrailReports sessionContext={sessionContext} />);
    const report = await screen.findByRole("article", { name: "Guardrail summary" });
    expect(within(report).getByRole("row", { name: /mask_pii/ })).toHaveTextContent("Enforcing");
    expect(within(report).getByRole("row", { name: /prompt_injection_watch/ })).toHaveTextContent("Monitoring");
    expect(within(report).getByRole("row", { name: /quiet_guardrail/ })).toHaveTextContent("Never");
    expect(within(report).getByRole("row", { name: /switched_off/ })).toHaveTextContent("Inactive");
    expect(within(report).getByRole("row", { name: /old_guardrail/ })).toHaveTextContent("Deleted");
    expect(within(report).getByRole("group", { name: "Findings" })).toHaveTextContent("15");
    expect(within(report).getByRole("group", { name: "Awaiting review" })).toHaveTextContent("3");
    expect(screen.getByText(/a range starts no earlier than 2026-09-13/)).toBeInTheDocument();
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
  });

  it("asks for another range", async () => {
    const paths = recordRequestPaths();
    server.use(...handlers());
    const user = userEvent.setup();
    render(<GuardrailReports sessionContext={sessionContext} />);
    await screen.findByRole("article");
    await user.type(screen.getByLabelText("From"), "2026-12-01");
    await user.type(screen.getByLabelText("To"), "2026-12-05");
    await vi.waitFor(() =>
      expect(paths).toContainEqual(expect.stringContaining("summary/?start=2026-12-01&end=2026-12-05")),
    );
    expect(screen.queryByLabelText("Period")).not.toBeInTheDocument();
  });

  it("says when there are no guardrails, and whose events these are", async () => {
    server.use(...summaryHandlers(emptySummary));
    render(<GuardrailReports sessionContext={sessionContext} />);
    expect(await screen.findByText("No guardrails to show.")).toBeInTheDocument();
    expect(screen.getByText("Only the events of your own LLMClients and Proxies.")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<GuardrailReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});

describe("the choice of a view", () => {
  it("opens a guardrail's detail, and returns", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    render(<GuardrailReports sessionContext={sessionContext} />);
    await user.click(await screen.findByRole("button", { name: "mask_pii" }));
    expect(await screen.findByRole("article", { name: "mask_pii" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the guardrails/ }));
    expect(await screen.findByRole("article", { name: "Guardrail summary" })).toBeInTheDocument();
  });

  it("opens a deleted guardrail's events", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    render(<GuardrailReports sessionContext={sessionContext} />);
    await user.click(await screen.findByRole("button", { name: "old_guardrail" }));
    expect(await screen.findByText("1 event shown")).toBeInTheDocument();
    expect(screen.getByText("old_guardrail (deleted)")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Guardrail" })).toHaveDisplayValue("old_guardrail");
  });

  it("is its page's, when it is given one", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    const onChoose = vi.fn();
    const { rerender } = render(<GuardrailReports sessionContext={sessionContext} onChoose={onChoose} />);
    await user.click(await screen.findByRole("button", { name: "Events awaiting review" }));
    expect(onChoose).toHaveBeenLastCalledWith("awaiting");
    await user.click(screen.getByRole("button", { name: "All events" }));
    expect(onChoose).toHaveBeenLastCalledWith("events");
    rerender(<GuardrailReports sessionContext={sessionContext} choice="awaiting" onChoose={onChoose} />);
    expect(await screen.findByText("2 events shown")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the guardrails/ }));
    expect(onChoose).toHaveBeenLastCalledWith(null);
  });
});

describe("the events", () => {
  it("are filtered by guardrail", async () => {
    server.use(...handlers());
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(<GuardrailReports sessionContext={sessionContext} choice="events" onChoose={onChoose} />);
    expect(await screen.findByText("7 events shown")).toBeInTheDocument();
    const menu = screen.getByRole("combobox", { name: "Guardrail" });
    await within(menu).findByRole("option", { name: "prompt_injection_watch" });
    await user.selectOptions(menu, "prompt_injection_watch");
    expect(await screen.findByText("1 event shown")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "prompt_injection_watch" }));
    expect(onChoose).toHaveBeenLastCalledWith("2");
    await user.selectOptions(menu, "All");
    expect(await screen.findByText("7 events shown")).toBeInTheDocument();
  });

  it("keep the chosen guardrail in the menu when the summary fails", async () => {
    server.use(...eventsHandlers(), ...errorHandlers);
    render(<GuardrailReports sessionContext={sessionContext} choice="deleted:old_guardrail" onChoose={vi.fn()} />);
    expect(await screen.findByText("1 event shown")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Guardrail" })).toHaveDisplayValue("old_guardrail");
  });
});
