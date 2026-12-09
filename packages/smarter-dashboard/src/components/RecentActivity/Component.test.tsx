import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { activity, appContext, journalEntry, sessionContext } from "@/mocks/fixtures";
import { server } from "@test/server";

import RecentActivity from "@/components/RecentActivity/Component";
import type { ActivityData } from "@/components/RecentActivity/Component";

const apiUrl = appContext.activityApiUrl;

const emptyPage = { page: 1, pageSize: 10, numPages: 1, count: 0 };

/** The table's row that shows this text. */
function rowWith(text: string): HTMLElement {
  const row = screen.getAllByRole("row").find((candidate) => within(candidate).queryByText(text) !== null);
  if (!row) throw new Error(`No row shows ${text}`);
  return row;
}

/** Answers each page that is asked for with the fixture, on that page, and records the pages asked for. */
function servePages(data: ActivityData = activity): number[] {
  const pages: number[] = [];
  server.use(
    http.post(apiUrl, async ({ request }) => {
      const body = (await request.json()) as { page?: number };
      const page = body.page ?? 1;
      pages.push(page);
      return HttpResponse.json({ ...data, pagination: { ...data.pagination, page } });
    }),
  );
  return pages;
}

describe("RecentActivity", () => {
  it("shows skeleton rows while the activity loads, and says Loading... once", () => {
    server.use(http.post(apiUrl, () => new Promise<Response>(() => {})));
    render(<RecentActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
    expect(screen.getAllByRole("row")).toHaveLength(5);
    expect(screen.getAllByText("Loading...")).toHaveLength(1);
  });

  it.each([
    [true, "No recent activity. Apply, deploy or delete a manifest, or send a prompt, and it will show here."],
    [false, "Activity journaling is turned off (waffle switch enable_journal)."],
  ])("explains an empty activity list, when journaling is %s", async (journal_enabled, message) => {
    server.use(
      http.post(apiUrl, () => HttpResponse.json({ journal_enabled, scope: "own", items: [], pagination: emptyPage })),
    );
    render(<RecentActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("lists each command's time, user, resource, tokens and message", async () => {
    servePages();
    render(<RecentActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
    await screen.findByText("prompt");
    const prompt = rowWith("prompt");
    expect(prompt).toHaveTextContent(new Date("2026-06-15T12:30:00Z").toLocaleString());
    expect(prompt).toHaveTextContent("admin");
    expect(prompt).toHaveTextContent("LLMClient");
    expect(within(prompt).getByTitle("1,053 tokens")).toHaveTextContent("1.1K");
    const deleted = rowWith("delete");
    expect(deleted).toHaveClass("recent-activity-failed");
    expect(deleted).toHaveTextContent("Not found");
    expect(screen.getByRole("columnheader", { name: "User" })).toBeInTheDocument();
    expect(screen.getByText("Your account's latest manifest commands and prompts")).toBeInTheDocument();
  });

  it.each([
    ["all", "Everyone's latest manifest commands and prompts", true],
    ["own", "Your latest manifest commands and prompts", false],
  ] as const)("says whose activity it lists, for scope %s", async (scope, title, userColumn) => {
    servePages({ ...activity, scope });
    render(<RecentActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "User" }) !== null).toBe(userColumn);
  });

  it("goes farther back in time, a page at a time", async () => {
    const pages = servePages();
    render(<RecentActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
    expect(await screen.findByText("Showing 1–10 of 24")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Showing 11–20 of 24")).toBeInTheDocument();
    expect(pages).toEqual([1, 2]);
  });

  it("opens a row's journal entry, with its request and response, in a dialog", async () => {
    servePages();
    let opened = "";
    server.use(
      http.post(`${apiUrl}:key/`, ({ params }) => {
        opened = String(params.key);
        return HttpResponse.json(journalEntry);
      }),
    );
    const user = userEvent.setup();
    render(<RecentActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
    await user.click(await screen.findByRole("button", { name: "Details of prompt LLMClient" }));
    const dialog = await screen.findByRole("dialog", { name: "Journal entry" });
    expect(await within(dialog).findByText("journal-entry-1")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Request")).toHaveTextContent('"content": "Hello"');
    expect(within(dialog).getByLabelText("Response")).toHaveTextContent('"total_tokens": 1053');
    expect(opened).toBe("journal-entry-1");
    await user.click(within(dialog).getAllByRole("button", { name: "Close" })[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says when a journal entry fails to load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    servePages();
    server.use(http.post(`${apiUrl}:key/`, () => HttpResponse.json({ error: "Not found." }, { status: 404 })));
    const user = userEvent.setup();
    render(<RecentActivity sessionContext={sessionContext} apiUrl={apiUrl} />);
    await user.click(await screen.findByRole("button", { name: "Details of prompt LLMClient" }));
    expect(await screen.findByText("Failed to load the journal entry: Request failed: 404")).toBeInTheDocument();
  });
});
