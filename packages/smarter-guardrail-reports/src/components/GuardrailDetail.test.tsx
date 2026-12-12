import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeDetail, sessionContext } from "@/mocks/fixtures";
import { detailHandlers, errorHandlers, eventsHandlers, handlers } from "@/mocks/handlers";
import { recordRequestPaths } from "@test/resourceReports";
import { server } from "@test/server";

import { GuardrailDetail } from "./GuardrailDetail";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("GuardrailDetail", () => {
  it("shows what the guardrail is, what it caught, and its events", async () => {
    server.use(...handlers());
    render(<GuardrailDetail sessionContext={sessionContext} guardrailId={1} />);
    const report = within(await screen.findByRole("article", { name: "mask_pii" }));
    expect(report.getByText("Masks personal information.")).toBeInTheDocument();
    expect(report.getByText("Personal information")).toBeInTheDocument();
    expect(report.getByRole("group", { name: "Findings" })).toHaveTextContent("9");
    expect(report.getByRole("figure", { name: "Findings per day" })).toBeInTheDocument();
    for (const title of ["Findings by day", "By outcome", "By source", "By stage", "By severity"]) {
      expect(report.getByRole("heading", { name: title })).toBeInTheDocument();
    }
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Back to the guardrails/ })).not.toBeInTheDocument();
    const events = within(screen.getByRole("region", { name: "Events" }));
    // its own, not prompt_injection_watch's or old_guardrail's.
    expect(await events.findByText("5 events shown")).toBeInTheDocument();
  });

  it("keeps the prompts' excerpts out of the printed document and its CSV files", async () => {
    server.use(...handlers());
    render(<GuardrailDetail sessionContext={sessionContext} guardrailId={1} />);
    expect(await screen.findByText("My number is [PHONE]")).toBeInTheDocument();
    const report = screen.getByRole("article", { name: "mask_pii" });
    expect(within(report).queryByText("My number is [PHONE]")).not.toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: /as CSV/ });
    expect(links).toHaveLength(5);
    for (const link of links) {
      expect(decodeURIComponent(link.getAttribute("href") ?? "")).not.toContain("[PHONE]");
    }
  });

  it("filters the events by a source of the table", async () => {
    const paths = recordRequestPaths();
    server.use(...handlers());
    const user = userEvent.setup();
    render(<GuardrailDetail sessionContext={sessionContext} guardrailId={1} />);
    const report = within(await screen.findByRole("article", { name: "mask_pii" }));
    await user.click(report.getByRole("button", { name: "campus_proxy (Proxy)" }));
    expect(await screen.findByText("1 event shown")).toBeInTheDocument();
    expect(paths).toContainEqual(expect.stringContaining("events/?guardrail=1&proxy=21"));
    await user.click(screen.getByRole("button", { name: "Source: campus_proxy (Proxy)" }));
    expect(await screen.findByText("5 events shown")).toBeInTheDocument();
  });

  it("asks for weeks, and another range", async () => {
    const paths = recordRequestPaths();
    server.use(...handlers());
    const user = userEvent.setup();
    render(<GuardrailDetail sessionContext={sessionContext} guardrailId={1} />);
    await user.selectOptions(await screen.findByLabelText("Period"), "week");
    expect(await screen.findByRole("heading", { name: "Findings by week" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Dec 7 – Dec 13, 2026" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("From"), "2026-12-01");
    await vi.waitFor(() =>
      expect(paths).toContainEqual(expect.stringContaining("detail/1/?granularity=week&start=2026-12-01")),
    );
    await user.selectOptions(screen.getByLabelText("Period"), "day");
    expect(await screen.findByRole("heading", { name: "Findings by day" })).toBeInTheDocument();
  });

  it("says when a guardrail never triggered", async () => {
    const report = makeDetail({ description: "", lastEventAt: null, scope: "account" });
    server.use(...detailHandlers(report), ...eventsHandlers([]));
    render(<GuardrailDetail sessionContext={sessionContext} guardrailId={1} />);
    expect(await screen.findByText("Never")).toBeInTheDocument();
    expect(await screen.findByText("No events match.")).toBeInTheDocument();
    expect(screen.getByText("Only the events of your account's LLMClients, Proxies and requests.")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<GuardrailDetail sessionContext={sessionContext} guardrailId={1} />);
    expect(await screen.findByText("Guardrail 1 not found.")).toBeInTheDocument();
  });
});
