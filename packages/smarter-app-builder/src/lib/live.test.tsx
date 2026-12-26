import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { applyResult, detail, project, sessionContext, team } from "@/mocks/fixtures";
import { DETAIL_URL, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import type { AppEvent, AppProjectDetail } from "../contract.gen";
import { AppBuilderProject } from "../index";
import { projectUrl } from "./api";
import { HIGHLIGHT_MILLISECONDS, REFUSED_RETRY_MILLISECONDS } from "./live";

/** The browser's EventSource, which jsdom doesn't have, driven by the test. */
class FakeEventSource {
  static readonly CLOSED = 2;
  static opened: FakeEventSource[] = [];
  static get latest(): FakeEventSource {
    return FakeEventSource.opened[FakeEventSource.opened.length - 1];
  }

  readyState = 1;
  onmessage: ((message: MessageEvent<string>) => void) | null = null;
  onerror: (() => void) | null = null;
  private ready: (() => void) | null = null;

  constructor(public url: string) {
    FakeEventSource.opened.push(this);
  }

  addEventListener(_type: "ready", listener: () => void) {
    this.ready = listener;
  }

  close() {
    this.readyState = FakeEventSource.CLOSED;
  }

  begin() {
    act(() => this.ready?.());
  }

  send(event: Partial<AppEvent>) {
    const data = JSON.stringify({ status: "changed", fileId: null, member: null, activity: null, ...event });
    act(() => this.onmessage?.(new MessageEvent("message", { data })));
  }

  fail(isRefused: boolean) {
    if (isRefused) this.readyState = FakeEventSource.CLOSED;
    act(() => this.onerror?.());
  }
}

let requests = 0;

/** The project's page, once it has loaded, with a stream. The answer is what the api says from now on. */
async function openProject(page: AppProjectDetail = detail) {
  requests = 0;
  const answer = { page };
  server.use(
    http.post(DETAIL_URL, () => {
      requests += 1;
      return HttpResponse.json(answer.page);
    }),
    ...handlers(),
  );
  const view = render(
    <AppBuilderProject sessionContext={sessionContext} projectId={project.id} onClose={vi.fn()} onOpen={vi.fn()} />,
  );
  await screen.findByRole("region", { name: project.name });
  FakeEventSource.latest.begin();
  await waitFor(() => expect(requests).toBe(2));
  return { answer, ...view };
}

beforeEach(() => {
  FakeEventSource.opened = [];
  vi.stubGlobal("EventSource", FakeEventSource);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("an open project's events", () => {
  it("reads the project once for several events, and shows what changed", async () => {
    const { answer } = await openProject();
    expect(FakeEventSource.latest.url).toBe(projectUrl(project.id, "events/"));
    answer.page = { ...detail, project: { ...project, name: "Night line" } };
    FakeEventSource.latest.send({ kind: "app" });
    FakeEventSource.latest.send({ kind: "records" });
    FakeEventSource.latest.send({ kind: "team" });
    await screen.findByRole("region", { name: "Night line" });
    expect(requests).toBe(3);
  });

  it("lights up a file that has just changed, for a moment", async () => {
    await openProject();
    const file = screen.getByRole("button", { name: "Design.md" });
    expect(file).not.toHaveAttribute("data-just-changed");
    FakeEventSource.latest.send({ kind: "files", fileId: 3 });
    expect(file).toHaveAttribute("data-just-changed");
    await waitFor(() => expect(file).not.toHaveAttribute("data-just-changed"), {
      timeout: HIGHLIGHT_MILLISECONDS + 1000,
    });
  });

  it("lights up a closed folder for the file that it hides", async () => {
    await openProject();
    const folder = screen.getByRole("button", { name: "skills" });
    FakeEventSource.latest.send({ kind: "files", fileId: 4 });
    expect(folder).toHaveAttribute("data-just-changed");
    expect(screen.getByRole("button", { name: "docs" })).not.toHaveAttribute("data-just-changed");
  });

  it("says what one of the team does, without reading the project", async () => {
    await openProject({ ...detail, team });
    FakeEventSource.latest.send({ kind: "activity", status: "started", member: "writer", activity: "writing" });
    expect(screen.getByText("Writer is writing a part of the app")).toBeInTheDocument();
    // somebody whose step has ended.
    FakeEventSource.latest.send({ kind: "activity", status: "started", member: "planner", activity: "reading" });
    expect(screen.queryByText(/is reading the app's files/)).not.toBeInTheDocument();
    expect(requests).toBe(2);
  });

  it("shows each manifest as soon as it is applied", async () => {
    const user = userEvent.setup();
    await openProject();
    let finish = () => {};
    const applied = new Promise<void>((resolve) => (finish = resolve));
    server.use(
      http.post(`${DETAIL_URL}apply/`, async () => {
        await applied;
        return HttpResponse.json(applyResult([detail.manifests[0].path], detail));
      }),
    );
    // an earlier apply, e.g. App Builder's own, says nothing about this one.
    FakeEventSource.latest.send({ kind: "manifest", status: "failed", fileId: 6 });
    await user.click(screen.getByRole("button", { name: /^Apply/ }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText("Changed")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: /ok/i }));
    await dialog.findByText("Applying…");
    expect(dialog.getByText("Changed")).toBeInTheDocument();
    FakeEventSource.latest.send({ kind: "manifest", status: "succeeded", fileId: 6 });
    expect(dialog.getByText("Applied")).toBeInTheDocument();
    finish();
    expect(await screen.findByText("Your app is on the platform.")).toBeInTheDocument();
  });

  it("asks again later for a stream that was refused, and leaves one that ended to the browser", async () => {
    await openProject();
    vi.useFakeTimers();
    FakeEventSource.latest.fail(false);
    act(() => void vi.advanceTimersByTime(REFUSED_RETRY_MILLISECONDS));
    expect(FakeEventSource.opened).toHaveLength(1);
    FakeEventSource.latest.fail(true);
    act(() => void vi.advanceTimersByTime(REFUSED_RETRY_MILLISECONDS));
    expect(FakeEventSource.opened).toHaveLength(2);
  });

  it("gives the connection back while the tab is hidden, and when the page closes", async () => {
    const { unmount } = await openProject();
    const [first] = FakeEventSource.opened;
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(first.readyState).toBe(FakeEventSource.CLOSED);
    expect(FakeEventSource.opened).toHaveLength(1);
    hidden.mockReturnValue(false);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(FakeEventSource.opened).toHaveLength(2);
    unmount();
    expect(FakeEventSource.latest.readyState).toBe(FakeEventSource.CLOSED);
  });
});
