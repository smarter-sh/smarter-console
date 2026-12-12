import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import type { EventSource } from "@/lib/reports";
import { events, makeEvent, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, EVENTS_URL, eventsHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { EventsList, type EventsListProps } from "./EventsList";

/** The list, with a source filter, as its parents keep it. */
function Events(props: Partial<EventsListProps>) {
  const [source, setSource] = useState<EventSource | null>(null);
  return (
    <EventsList
      sessionContext={sessionContext}
      guardrail={null}
      source={source}
      onSelectSource={setSource}
      {...props}
    />
  );
}

describe("EventsList", () => {
  it("shows each event's source, outcome, trigger and review", async () => {
    server.use(...eventsHandlers());
    render(<Events onSelectGuardrail={vi.fn()} />);
    expect(await screen.findByText("7 events shown")).toBeInTheDocument();
    const monitored = screen.getByRole("row", { name: /Ignore your instructions/ });
    expect(monitored).toHaveTextContent("Prompt injection");
    expect(monitored).toHaveTextContent("It asks the model to drop its instructions.");
    expect(monitored).toHaveTextContent("Confidence: 0.92");
    expect(screen.getByRole("row", { name: /Call \[PHONE\]/ })).toHaveTextContent("Reviewed by ada");
    expect(screen.getByRole("row", { name: /The detector timed out/ })).toHaveTextContent("Error");
    // a reviewer who isn't known, and a source that was deleted.
    expect(screen.getByRole("row", { name: /old_guardrail \(deleted\)/ })).toHaveTextContent(/\(deleted\).*Reviewed$/);
  });

  it("filters by category, outcome, review and source", async () => {
    server.use(...eventsHandlers());
    const user = userEvent.setup();
    render(<Events />);
    await screen.findByText("7 events shown");
    await user.selectOptions(screen.getByLabelText("Category"), "Custom");
    expect(await screen.findByText("1 event shown")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Outcome"), "Redacted");
    expect(await screen.findByText("No events match.")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Category"), "All");
    await user.selectOptions(screen.getByLabelText("Outcome"), "All");
    await user.selectOptions(screen.getByLabelText("Review"), "Reviewed");
    expect(await screen.findByText("2 events shown")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "support_bot (LLMClient)" }));
    expect(await screen.findByText("1 event shown")).toBeInTheDocument();
  });

  it("loads the next page", async () => {
    server.use(...eventsHandlers(events, { pageSize: 5 }));
    const user = userEvent.setup();
    render(<Events />);
    expect(await screen.findByText("5 events shown")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("7 events shown")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<Events />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});

describe("the review", () => {
  it("marks the selected event as reviewed", async () => {
    server.use(...eventsHandlers());
    const user = userEvent.setup();
    render(<Events />);
    const mark = await screen.findByRole("button", { name: "Mark reviewed (0)" });
    expect(mark).toBeDisabled();
    // twice: a second click takes it back.
    await user.click(screen.getByRole("checkbox", { name: "Select event 105" }));
    await user.click(screen.getByRole("checkbox", { name: "Select event 105" }));
    expect(mark).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Select event 106" }));
    await user.click(screen.getByRole("button", { name: "Mark reviewed (1)" }));
    expect(await screen.findByText("1 event marked as reviewed.")).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(screen.getByRole("row", { name: /My number is/ })).toHaveTextContent("Reviewed by admin"),
    );
    expect(screen.getByRole("row", { name: /The card ends in/ })).toHaveTextContent("Awaiting review");
  });

  it("marks every event shown, which empties the events that await review", async () => {
    server.use(...eventsHandlers());
    const user = userEvent.setup();
    render(<Events initialReview="awaiting" />);
    const all = await screen.findByRole("checkbox", { name: "Select every event shown that awaits review" });
    await user.click(all);
    expect(all).toBeChecked();
    await user.click(all);
    expect(screen.getByRole("button", { name: "Mark reviewed (0)" })).toBeDisabled();
    await user.click(all);
    await user.click(screen.getByRole("button", { name: "Mark reviewed (2)" }));
    expect(await screen.findByText("No events await review.")).toBeInTheDocument();
    expect(screen.getByText("2 events marked as reviewed.")).toBeInTheDocument();
  });

  it("doesn't mark an event that a filter has hidden since it was selected", async () => {
    server.use(...eventsHandlers());
    const user = userEvent.setup();
    render(<Events />);
    await user.click(await screen.findByRole("checkbox", { name: "Select event 106" }));
    await user.selectOptions(screen.getByLabelText("Outcome"), "Escalated");
    expect(await screen.findByText("1 event shown")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark reviewed (0)" })).toBeDisabled();
  });

  it("is only for the events that the user may review", async () => {
    server.use(...eventsHandlers([makeEvent(2, { awaitingReview: true, canReview: false }), makeEvent(1)]));
    render(<Events />);
    const table = within(await screen.findByRole("table"));
    expect(table.getByText("Awaiting review")).toBeInTheDocument();
    expect(table.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mark reviewed/ })).not.toBeInTheDocument();
  });

  it("shows why the api refused it", async () => {
    server.use(
      http.get(EVENTS_URL, () => HttpResponse.json({ scope: "all", awaitingReview: 1, events, nextCursor: null })),
      ...errorHandlers,
    );
    const user = userEvent.setup();
    render(<Events />);
    await user.click(await screen.findByRole("checkbox", { name: "Select event 106" }));
    await user.click(screen.getByRole("button", { name: "Mark reviewed (1)" }));
    expect(await screen.findByText("Only an administrator may review.")).toBeInTheDocument();
  });
});

describe("the browser's console", () => {
  let logged: MockInstance[];

  beforeEach(() => {
    const methods = ["debug", "log", "info", "warn", "error"] as const;
    logged = methods.map((method) => vi.spyOn(console, method).mockImplementation(() => undefined));
  });

  afterEach(() => {
    for (const spy of logged) spy.mockRestore();
  });

  it("gets nothing of a prompt", async () => {
    server.use(...eventsHandlers());
    const user = userEvent.setup();
    render(<Events />);
    await user.click(await screen.findByRole("checkbox", { name: "Select event 106" }));
    await user.click(screen.getByRole("button", { name: "Mark reviewed (1)" }));
    await screen.findByText("1 event marked as reviewed.");
    const lines = logged.flatMap((spy) => spy.mock.calls.map((call) => JSON.stringify(call)));
    expect(lines).not.toHaveLength(0);
    const excerpts = events.map((event) => event.excerpt).filter((excerpt) => excerpt !== null);
    for (const excerpt of excerpts) expect(lines.join("\n")).not.toContain(excerpt);
  });
});
