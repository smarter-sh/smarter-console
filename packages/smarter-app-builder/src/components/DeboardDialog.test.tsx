import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { connectedFolder, detail, noDeboard, readyDeboard, sessionContext } from "@/mocks/fixtures";
import { DETAIL_URL, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import type { AppDeboard, AppFolder } from "../contract.gen";
import { DeboardDialog } from "./DeboardDialog";

function open(folder: AppFolder = detail.folder) {
  const onClose = vi.fn();
  const onConnect = vi.fn();
  render(
    <DeboardDialog
      sessionContext={sessionContext}
      detail={{ ...detail, folder }}
      onClose={onClose}
      onConnect={onConnect}
    />,
  );
  return { user: userEvent.setup(), onClose, onConnect };
}

/** The api answers with each of these in turn, and then with the last one. */
function answers(...states: AppDeboard[]) {
  let count = 0;
  return http.post(`${DETAIL_URL}deboard/`, () => {
    const state = states[Math.min(count, states.length - 1)];
    count += 1;
    return HttpResponse.json(state);
  });
}

const step = (name: RegExp) => within(screen.getByRole("region", { name }));

describe("DeboardDialog", () => {
  afterEach(() => vi.restoreAllMocks());

  it("prepares, downloads and then removes the app", async () => {
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.href);
    });
    let isDownloaded = false;
    server.use(
      http.post(`${DETAIL_URL}deboard/`, () =>
        HttpResponse.json(isDownloaded ? { ...readyDeboard, isDownloaded } : noDeboard),
      ),
      http.post(`${DETAIL_URL}deboard/download/`, () => {
        isDownloaded = true;
      }),
      ...handlers(),
    );
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: "Prepare the download" }));
    const differences = within(await screen.findByRole("list", { name: "Differences" }));
    expect(differences.getByText("It was changed on the platform: spec.config.pattern.")).toBeInTheDocument();
    expect(screen.getByText(/all of the data in Database clinic, FileStore clinic_letters/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove this app/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Download (3.2 MB)" }));
    const remove = await screen.findByRole("button", { name: "Remove this app from Smarter" });
    expect(clicked).toEqual(["https://storage.example.com/app.zip"]);
    expect(remove).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: /I have opened the download/ }));
    await user.click(remove);
    expect(await screen.findByRole("status")).toHaveTextContent("Your app is no longer on the platform.");
    expect(screen.getByText("Removed")).toBeInTheDocument();
  });

  it("follows the worker's steps until the download is ready", async () => {
    const texts = { "": "Waiting", comparing: "Comparing", databases: "databases", files: "files", saving: "Saving" };
    for (const [name, text] of Object.entries(texts)) {
      server.use(answers({ ...noDeboard, status: "running", step: name as AppDeboard["step"] }), ...handlers());
      const { unmount } = render(
        <DeboardDialog sessionContext={sessionContext} detail={detail} onClose={vi.fn()} onConnect={vi.fn()} />,
      );
      expect(await screen.findByRole("status")).toHaveTextContent(text);
      unmount();
    }
    server.use(answers({ ...noDeboard, status: "waiting" }, readyDeboard), ...handlers());
    open();
    expect(await screen.findByRole("button", { name: /^Download/ }, { timeout: 4000 })).toBeInTheDocument();
  });

  it("says in what way the files and the platform differ", async () => {
    const states = ["new", "modified", "deleted", "missing", "unknown"] as const;
    const differences = states.map((state) => ({ state, path: state, kind: "Guardrail", name: state, fields: [] }));
    server.use(
      answers({ ...readyDeboard, differences, databases: [], fileStores: [], leftOut: ["Database empty"] }),
      ...handlers(),
    );
    open();
    const list = within(await screen.findByRole("list", { name: "Differences" }));
    for (const text of [
      /never applied/,
      /file changed since/,
      /still has what it made/,
      /another name/,
      /not compare/,
    ]) {
      expect(list.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByText(/keeps no data for your app.*These are empty: Database empty/)).toBeInTheDocument();
  });

  it("asks to prepare it again when the link expired or it failed", async () => {
    server.use(answers({ ...readyDeboard, hasLink: false, differences: [] }), ...handlers());
    const { user } = open();
    expect(await screen.findByText(/has expired/)).toBeInTheDocument();
    expect(screen.getByText("Your app's files and the platform agree.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Download/ })).not.toBeInTheDocument();
    server.use(
      http.post(`${DETAIL_URL}deboard/prepare/`, () =>
        HttpResponse.json({ ...noDeboard, status: "failed", problem: "The Secret is gone." }),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Prepare it again" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The Secret is gone.");
    server.use(http.post(`${DETAIL_URL}deboard/prepare/`, () => HttpResponse.json({ ...noDeboard, status: "failed" })));
    await user.click(screen.getByRole("button", { name: "Prepare the download" }));
    expect(await screen.findByText(/could not be made/)).toBeInTheDocument();
  });

  it("says what GitHub doesn't have yet", async () => {
    const onGitHub = { ...connectedFolder, ahead: 0, behind: 0, changes: [], conflicts: [] };
    server.use(...handlers());
    const { user, onConnect } = open();
    await user.click(step(/GitHub/).getByRole("button", { name: "Connect a folder" }));
    expect(onConnect).toHaveBeenCalledOnce();
    const cases: [AppFolder, RegExp[]][] = [
      [
        connectedFolder,
        [/1 file changed both/, /2 changed files aren't committed/, /2 commits aren't/, /1 commit is on/],
      ],
      [{ ...onGitHub, hasRemote: false }, [/isn't linked to a repository/]],
      [onGitHub, [/^GitHub has the newest version/]],
    ];
    for (const [folder, texts] of cases) {
      const { unmount } = render(
        <DeboardDialog
          sessionContext={sessionContext}
          detail={{ ...detail, folder }}
          onClose={vi.fn()}
          onConnect={vi.fn()}
        />,
      );
      for (const text of texts) expect(screen.getByText(text)).toBeInTheDocument();
      unmount();
    }
  });

  it("names what something else keeps, and shows the server's refusal", async () => {
    server.use(answers({ ...readyDeboard, isDownloaded: true }), ...handlers());
    server.use(
      http.post(
        `${DETAIL_URL}deboard/remove/`,
        () => HttpResponse.json({ error: "Please download your app first." }, { status: 409 }),
        { once: true },
      ),
      http.post(`${DETAIL_URL}deboard/remove/`, () =>
        HttpResponse.json({
          results: [
            { path: "a", kind: "Guardrail", name: "dosage", status: "kept", message: "LLMClient other uses it." },
            { path: "b", kind: "LLMClient", name: "desk", status: "deleted", message: "" },
          ],
        }),
      ),
    );
    const { user, onClose } = open();
    await user.click(await screen.findByRole("checkbox"));
    const remove = screen.getByRole("button", { name: "Remove this app from Smarter" });
    await user.click(remove);
    expect(await screen.findByRole("alert")).toHaveTextContent("Please download your app first.");
    await waitFor(() => expect(remove).toBeEnabled());
    await user.click(remove);
    expect(await screen.findByRole("status")).toHaveTextContent(/still on the platform/);
    expect(screen.getByText("LLMClient other uses it.")).toBeInTheDocument();
    expect(screen.getByText("Kept")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Close" })[0]);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
