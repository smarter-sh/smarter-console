import { render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { appContext, sessionContext, slackActivity } from "@/mocks/fixtures";
import { slackActivityHandler } from "@/mocks/handlers";
import { server } from "@test/server";

import SlackActivity from "@/components/SlackActivity/Component";
import { formatPostedAt, messageStatus } from "@/components/SlackActivity/format";

const apiUrl = appContext.slackActivityApiUrl;

function renderSlackActivity() {
  return render(<SlackActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
}

describe("SlackActivity", () => {
  it("renders nothing while the messages load", () => {
    server.use(http.post(apiUrl, () => new Promise<Response>(() => {})));
    const { container } = renderSlackActivity();
    expect(container).toBeEmptyDOMElement();
  });

  it("lists the newest messages, each linked to Slack in a new tab, with when it was posted", async () => {
    server.use(slackActivityHandler);
    renderSlackActivity();
    const region = await screen.findByRole("region", { name: "Latest Runtime Activity" });
    expect(region).toHaveTextContent("The newest posts in #smarter on Slack");
    const items = within(region).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    const [first] = slackActivity.messages;
    const link = within(items[0]).getByRole("link", { name: (name: string) => name.includes(first.text) });
    expect(link).toHaveAttribute("href", first.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(within(items[0]).getByText(formatPostedAt(first.postedAt))).toHaveAttribute("datetime", first.postedAt);
    expect(within(region).getByRole("link", { name: "Join the Slack workspace" })).toHaveAttribute(
      "href",
      slackActivity.slackUrl,
    );
  });

  it("names no channel, and has no invite, when the response has neither", async () => {
    server.use(http.post(apiUrl, () => HttpResponse.json({ ...slackActivity, channel: "", slackUrl: "" })));
    renderSlackActivity();
    const region = await screen.findByRole("region", { name: "Latest Runtime Activity" });
    expect(region).toHaveTextContent("The newest posts in the project's Slack channel");
    expect(screen.queryByRole("link", { name: "Join the Slack workspace" })).not.toBeInTheDocument();
  });

  it("renders nothing on a platform without a Slack channel", async () => {
    let answered = false;
    server.use(
      http.post(apiUrl, () => {
        answered = true;
        return HttpResponse.json({ messages: [], channel: "", slackUrl: "" });
      }),
    );
    const { container } = renderSlackActivity();
    await waitFor(() => expect(answered).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the error of a failed request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.post(apiUrl, () => HttpResponse.json({ error: "down" }, { status: 503 })));
    renderSlackActivity();
    const region = await screen.findByRole("region", { name: "Latest Runtime Activity" });
    await waitFor(() => expect(region).toHaveTextContent("Failed to load the latest activity: Request failed: 503"));
  });

  it("shows the outcome of each workflow's result", async () => {
    server.use(slackActivityHandler);
    renderSlackActivity();
    const region = await screen.findByRole("region", { name: "Latest Runtime Activity" });
    const items = within(region).getAllByRole("listitem");
    // ✅ Deployed, then ❌ Tests failed: a dot of each outcome, which a screen reader names.
    expect(within(items[0]).getByRole("img", { name: "Passed" })).toHaveClass("community-status-passed");
    expect(within(items[1]).getByRole("img", { name: "Failed" })).toHaveClass("community-status-failed");
  });

  it("reads a result's outcome from its emoji", () => {
    expect(messageStatus("✅ Deployed")).toBe("passed");
    expect(messageStatus("  ❌ Tests failed")).toBe("failed");
    expect(messageStatus("🚨 Backup failed")).toBe("warning");
    expect(messageStatus("Released v2")).toBe("other");
  });

  it("formats a time, and keeps one it can't read", () => {
    expect(formatPostedAt("not a time")).toBe("not a time");
    expect(formatPostedAt("2026-12-15T18:04:00Z")).toMatch(/2026/);
  });
});
