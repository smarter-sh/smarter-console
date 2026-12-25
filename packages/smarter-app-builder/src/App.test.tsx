import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  connectedFolder,
  detail,
  newDetail,
  newProject,
  newProjectRow,
  project,
  projectRow,
  sessionContext,
  team,
  WELCOME,
} from "@/mocks/fixtures";
import { actionErrorHandlers, DETAIL_URL, errorHandlers, handlers } from "@/mocks/handlers";
import { server } from "@test/server";

import type { OnboardingContext } from "@smarter/onboarding";

import { AppBuilderProject, AppBuilderProjects } from "./index";
import { repositoryName } from "./lib/apps";

/** The project's page, once it has loaded. */
async function openProject() {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onOpen = vi.fn();
  render(
    <AppBuilderProject sessionContext={sessionContext} projectId={project.id} onClose={onClose} onOpen={onOpen} />,
  );
  await screen.findByRole("region", { name: project.name });
  return { user, onClose, onOpen };
}

describe("the tour", () => {
  const unseen = () => {
    const seen: string[] = [];
    const context: OnboardingContext = {
      enabled: true,
      apiUrl: "/api/web/console/onboarding/seen/",
      seen: [],
      csrfCookieName: "csrftoken",
      cookieDomain: "localhost",
      onSeen: (hint) => void seen.push(hint),
    };
    const outcomes: unknown[] = [];
    server.use(
      http.post(context.apiUrl, async ({ request }) => {
        outcomes.push(await request.json());
        return HttpResponse.json({ seen: ["app_builder_tour"] });
      }),
      ...handlers([projectRow]),
    );
    return { context, seen, outcomes };
  };
  const props = { sessionContext, projectId: project.id, onClose: vi.fn(), onOpen: vi.fn() };

  it("opens by itself on the first visit, explains App Builder, and then shows the page's windows", async () => {
    const user = userEvent.setup();
    const { context, seen, outcomes } = unseen();
    render(<AppBuilderProject {...props} onboarding={context} />);
    const dialog = within(await screen.findByRole("dialog", { name: /You know the work/ }));
    expect(dialog.getByRole("img", { name: /comes out as a complete application/ })).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("dialog", { name: /from an idea to a working app/ })).toBeInTheDocument();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(screen.getByRole("dialog", { name: "The decisions stay yours" })).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Go to step 5" }));
    await user.click(screen.getByRole("button", { name: "Show me around" }));
    expect(screen.queryByRole("dialog", { name: "The decisions stay yours" })).not.toBeInTheDocument();
    expect(seen).toEqual(["app_builder_tour"]);
    await waitFor(() => expect(outcomes).toEqual([{ hint: "app_builder_tour", outcome: "completed" }]));
  });

  it("waits for the welcome dialog, and is dismissed with Escape, a click outside it, or Skip", async () => {
    const user = userEvent.setup();
    const { context, outcomes } = unseen();
    const welcome = document.createElement("div");
    welcome.className = "smarter-welcome-backdrop";
    document.body.append(welcome);
    render(<AppBuilderProject {...props} onboarding={context} />);
    await screen.findByRole("region", { name: project.name });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    welcome.remove();
    await screen.findByRole("dialog");
    await user.keyboard("{Shift>}{Tab}{/Shift}{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tour" }));
    const dialog = screen.getByRole("dialog");
    // eslint-disable-next-line testing-library/no-node-access -- the backdrop has no role of its own.
    await user.click(dialog.parentElement!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tour" }));
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(outcomes).toEqual([{ hint: "app_builder_tour", outcome: "dismissed" }]);
  });

  it("stays closed once seen, and opens from the list with the Tour button", async () => {
    const user = userEvent.setup();
    server.use(...handlers([projectRow]));
    render(<AppBuilderProjects sessionContext={sessionContext} onOpen={vi.fn()} />);
    await screen.findByRole("button", { name: project.name });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tour" }));
    await user.click(screen.getByRole("button", { name: "Go to step 5" }));
    expect(screen.queryByRole("button", { name: "Show me around" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start designing" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("the guide to git and GitHub", () => {
  afterEach(() => localStorage.clear());

  it("opens by itself for a person who is new to making apps, until they close it", async () => {
    const user = userEvent.setup();
    server.use(...handlers([newProjectRow], { ...newDetail, explainsGit: true }));
    const props = { sessionContext, projectId: newProject.id, onClose: vi.fn(), onOpen: vi.fn() };
    const { unmount } = render(<AppBuilderProject {...props} />);
    expect(await screen.findByRole("tab", { name: "Git and GitHub" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("link", { name: "New repository" })).toHaveAttribute("href", "https://github.com/new");
    await user.click(screen.getByRole("button", { name: "Close Git and GitHub" }));
    unmount();
    render(<AppBuilderProject {...props} />);
    await screen.findByRole("region", { name: newProject.name });
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    await user.click(
      within(screen.getByRole("toolbar", { name: "Views" })).getByRole("button", { name: "Git and GitHub" }),
    );
    expect(screen.getByRole("tab", { name: "Git and GitHub" })).toBeInTheDocument();
  });

  it("suggests a name for the repository", () => {
    expect(repositoryName("After-hours Assistant!")).toBe("after-hours-assistant");
    expect(repositoryName("我的应用")).toBe("my-app");
  });
});

describe("the hint above the message box", () => {
  afterEach(() => localStorage.clear());

  it("tells a new person about the microphone and their files, until they close it", async () => {
    const user = userEvent.setup();
    server.use(...handlers([newProjectRow], { ...newDetail, explainsGit: true }));
    const props = { sessionContext, projectId: newProject.id, onClose: vi.fn(), onOpen: vi.fn() };
    const { unmount } = render(<AppBuilderProject {...props} />);
    const hint = await screen.findByRole("complementary", { name: "Two quicker ways to explain" });
    expect(hint).toHaveTextContent(/Press the microphone/);
    expect(hint).toHaveTextContent(/Press the plus, or drop files here/);
    await user.click(within(hint).getByRole("button", { name: "Close the hint" }));
    expect(hint).not.toBeInTheDocument();
    unmount();
    render(<AppBuilderProject {...props} />);
    await screen.findByRole("region", { name: newProject.name });
    expect(screen.queryByRole("complementary", { name: "Two quicker ways to explain" })).not.toBeInTheDocument();
  });

  it("isn't shown to a person who has made an app lately", async () => {
    server.use(...handlers([projectRow]));
    await openProject();
    expect(screen.queryByRole("complementary", { name: "Two quicker ways to explain" })).not.toBeInTheDocument();
  });
});

describe("AppBuilderProjects", () => {
  const rows = () => screen.getAllByRole("row").slice(1);
  const openList = async (props: { resume?: boolean } = {}) => {
    const onOpen = vi.fn();
    render(<AppBuilderProjects sessionContext={sessionContext} onOpen={onOpen} {...props} />);
    return { user: userEvent.setup(), onOpen };
  };

  it("lists the apps with how far each one is, and opens the one that the user picks", async () => {
    server.use(...handlers([newProjectRow, projectRow]));
    const { user, onOpen } = await openList();
    await user.click(await screen.findByRole("button", { name: project.name }));
    expect(onOpen).toHaveBeenLastCalledWith(project.id);
    const row = within(rows()[1]);
    expect(row.getByText("1 of 3 applied")).toBeInTheDocument();
    expect(row.getByText("Changes to apply")).toBeInTheDocument();
    expect(within(rows()[0]).getByText("Designing")).toBeInTheDocument();
    await user.click(row.getByText(project.description));
    await user.click(row.getByRole("button", { name: "Open this app" }));
    expect(onOpen).toHaveBeenCalledTimes(3);
  });

  it("searches and sorts the apps", async () => {
    server.use(...handlers([newProjectRow, projectRow]));
    const { user } = await openList();
    await screen.findByRole("button", { name: project.name });
    const names = () => rows().map((row) => within(row).getAllByRole("button")[0].textContent);
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(names()).toEqual([newProject.name, project.name]);
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(names()).toEqual([project.name, newProject.name]);
    await user.click(screen.getByRole("button", { name: "Status" }));
    expect(names()).toEqual([newProject.name, project.name]);
    await user.type(screen.getByRole("searchbox"), "vaccine PET");
    expect(names()).toEqual([project.name]);
    await user.type(screen.getByRole("searchbox"), "xyz");
    expect(screen.getByText("No app matches your search.")).toBeInTheDocument();
  });

  it("renames and deletes an app from its row", async () => {
    const requests: string[] = [];
    let listed = 0;
    server.use(
      http.post("/api/web/appbuilder/projects/", () => {
        listed += 1;
      }),
      http.post(`${DETAIL_URL}:action/`, ({ params }) => {
        requests.push(String(params.action));
      }),
      ...handlers([projectRow]),
    );
    const { user, onOpen } = await openList();
    await user.click(await screen.findByRole("button", { name: "Rename this app" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Delete this app and everything in it" }));
    await user.click(screen.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(requests).toEqual(["delete"]);
    await waitFor(() => expect(listed).toBe(2));
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(listed).toBe(3));
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("goes on with the app that the user worked on last", async () => {
    server.use(...handlers([projectRow, newProjectRow]));
    const { onOpen } = await openList({ resume: true });
    await waitFor(() => expect(onOpen).toHaveBeenCalledWith(project.id));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows the list to a user who has no app to go on with", async () => {
    server.use(...handlers([]));
    const { onOpen } = await openList({ resume: true });
    expect(await screen.findByText("You have no apps yet.")).toBeInTheDocument();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("creates an app and opens it", async () => {
    server.use(...handlers([]));
    const onOpen = vi.fn();
    render(<AppBuilderProjects sessionContext={sessionContext} onOpen={onOpen} />);
    expect(await screen.findByText("You have no apps yet.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "New app" }));
    await waitFor(() => expect(onOpen).toHaveBeenCalledExactlyOnceWith(newProject.id));
  });

  it("says why the list or a new app failed", async () => {
    server.use(...errorHandlers);
    render(<AppBuilderProjects sessionContext={sessionContext} onOpen={vi.fn()} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your apps failed to load: App Builder is not available.",
    );
    await userEvent.click(screen.getByRole("button", { name: "New app" }));
    expect(await screen.findByText(/The app could not be created/)).toBeInTheDocument();
  });
});

describe("AppBuilderProject", () => {
  it("shows the Explorer, the design in the editor, and the conversation", async () => {
    server.use(...handlers());
    const { user } = await openProject();
    expect(await screen.findByText(WELCOME)).toBeInTheDocument();
    // the project keeps one conversation.
    expect(screen.queryByRole("button", { name: "Start a new chat" })).not.toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Files" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("Design.md");
    expect(await screen.findByRole("heading", { name: "What it is for" })).toBeInTheDocument();
    expect(screen.getByText("routine").tagName).toBe("STRONG");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("1 failed");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("0 of 1 applied");
    await user.click(screen.getByRole("button", { name: "Requirements and decisions" }));
    const side = within(screen.getByRole("region", { name: "Requirements and decisions" }));
    expect(side.getByRole("heading", { name: "Requirements" })).toBeInTheDocument();
    expect(side.getByText("It never suggests a dose.")).toBeInTheDocument();
    expect(side.getByText("The clinic's licence.")).toBeInTheDocument();
    expect(side.getByRole("heading", { name: "Decisions" })).toBeInTheDocument();
    expect(side.getByRole("heading", { name: "App Builder's notes" })).toBeInTheDocument();
    expect(side.getByText("Ask who answers on Sundays.")).toBeInTheDocument();
    // the notes aren't the person's, so the status bar doesn't count them.
    expect(screen.getByRole("contentinfo")).toHaveTextContent("2 requirements and decisions");
  });

  it("says what will appear in a new app", async () => {
    server.use(...handlers([newProjectRow], newDetail));
    render(
      <AppBuilderProject
        sessionContext={sessionContext}
        projectId={newProject.id}
        onClose={vi.fn()}
        onOpen={vi.fn()}
      />,
    );
    expect(await screen.findByText(/^The app's files appear here/)).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Passwords and keys/ })).not.toBeInTheDocument();
    const editor = within(screen.getByRole("region", { name: "Editor" }));
    await userEvent.click(editor.getByRole("button", { name: "Requirements and decisions" }));
    expect(screen.getByText("Nothing has been recorded yet.")).toBeInTheDocument();
  });

  it("shows what App Builder writes while the page is open, and keeps it when a refresh fails", async () => {
    let requests = 0;
    server.use(
      http.post(DETAIL_URL, () => {
        requests += 1;
        if (requests === 1) return HttpResponse.json({ ...detail, design: "" });
        if (requests === 2) return HttpResponse.json(detail);
        return HttpResponse.json({ error: "Busy." }, { status: 500 });
      }),
      ...handlers(),
    );
    await openProject();
    expect(await screen.findByRole("heading", { name: "What it is for" }, { timeout: 5000 })).toBeInTheDocument();
    await waitFor(() => expect(requests).toBeGreaterThan(2), { timeout: 5000 });
    expect(screen.getByRole("heading", { name: "What it is for" })).toBeInTheDocument();
  }, 15000);

  it("never runs a script that a design holds", async () => {
    const design = '# Plan\n\n<img src="x" onerror="window.hacked = true">\n\n[link](javascript:alert(1))';
    server.use(
      http.post(`${DETAIL_URL}file/`, () => HttpResponse.json({ path: detail.designPath, content: design })),
      ...handlers(),
    );
    await openProject();
    await screen.findByRole("heading", { name: "Plan" });
    const html = screen.getByRole("tabpanel").innerHTML;
    expect(html).toContain("link");
    // the image is shown as the text that it was written as, not as an element.
    expect(html).not.toContain("<img");
    expect(html).not.toContain('href="javascript');
  });

  it("shows the app's files as a tree, and opens one", async () => {
    server.use(...handlers());
    const { user } = await openProject();
    const tree = within(screen.getByRole("navigation", { name: "Files" }));
    // the folders first, and those of the app itself open.
    const names = tree.getAllByRole("button").map((button) => button.textContent);
    expect(names).toEqual([
      project.name,
      "docs",
      "ARCHITECTURE.svg",
      "Design.md",
      "skills",
      "src",
      "backoffice",
      "frontoffice",
      "CLAUDE.md",
    ]);
    await user.click(tree.getByRole("button", { name: "CLAUDE.md" }));
    expect(await screen.findByText("design", { selector: "strong" })).toBeInTheDocument();
    await user.click(tree.getByRole("button", { name: "frontoffice" }));
    await user.click(tree.getByRole("button", { name: "guardrails" }));
    await user.click(tree.getByRole("button", { name: /dosage\.yaml/ }));
    const file = within(screen.getByRole("tabpanel", { name: "dosage.yaml" }));
    expect(file.getByRole("alert")).toHaveTextContent("It could not be applied: The pattern is not valid.");
    expect(await file.findByText(/clinic_dosage/)).toBeInTheDocument();
    await user.click(tree.getByRole("button", { name: "llm-clients" }));
    expect(tree.getByRole("button", { name: /old\.yaml/ })).toBeDisabled();
    await user.click(tree.getByRole("button", { name: "frontoffice" }));
    expect(tree.queryByRole("button", { name: "guardrails" })).not.toBeInTheDocument();
    // a file that is gone by now.
    await user.click(tree.getByRole("button", { name: "backoffice" }));
    await user.click(tree.getByRole("button", { name: "secrets" }));
    await user.click(tree.getByRole("button", { name: /clinic\.yaml/ }));
    expect(await screen.findByText("This file doesn't exist.")).toBeInTheDocument();
    // closing the tab that is shown shows the last one left, and then the design.
    const selected = () => screen.getByRole("tab", { selected: true }).textContent;
    await user.click(screen.getByRole("button", { name: "Close clinic.yaml" }));
    expect(selected()).toBe("dosage.yaml");
    // with no file open, the editor offers the design.
    for (const name of ["CLAUDE.md", "dosage.yaml", "Design.md"]) {
      await user.click(screen.getByRole("button", { name: `Close ${name}` }));
    }
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open the design" }));
    expect(selected()).toBe("Design.md");
  });

  it("takes the value of a password that the app needs, and never keeps it", async () => {
    const saved: unknown[] = [];
    server.use(
      http.post(`${DETAIL_URL}secrets/save/`, async ({ request }) => {
        saved.push(await request.clone().json());
      }),
      ...handlers(),
    );
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Passwords and keys: 1 to enter" }));
    expect(screen.getByText("Saved")).toBeInTheDocument();
    const input = screen.getByLabelText("clinic_db_password");
    expect(input).toHaveAttribute("type", "password");
    await user.type(input, "hunter2{Enter}");
    await waitFor(() => expect(input).toHaveValue(""));
    expect(saved).toEqual([{ name: "clinic_db_password", secret: "hunter2" }]);
    server.use(...actionErrorHandlers);
    await user.type(input, "hunter2{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("It could not be saved: App Builder is not available.");
  });

  it("takes the app out of Smarter, or connects a folder first", async () => {
    server.use(...handlers());
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Deboard" }));
    const dialog = within(screen.getByRole("dialog", { name: "Take this app out of Smarter" }));
    expect(await dialog.findByRole("button", { name: "Prepare the download" })).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Connect a folder" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Your folder" })).toBeInTheDocument();
  });

  it("forgets the conversation after a warning, and starts a new one", async () => {
    let isForgotten = false;
    server.use(
      http.post(DETAIL_URL, () =>
        HttpResponse.json(isForgotten ? { ...detail, chat: { ...detail.chat, sessionKey: "a".repeat(64) } } : detail),
      ),
      http.post(`${DETAIL_URL}forget/`, () => {
        isForgotten = true;
      }),
      ...handlers(),
    );
    const { user, onClose } = await openProject();
    const before = await screen.findByText(WELCOME);
    await user.click(screen.getByRole("button", { name: "Forget" }));
    const dialog = within(screen.getByRole("dialog", { name: "Forget this conversation?" }));
    expect(dialog.getByText(/audit journal/)).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    // the chat is another one, and not the old one with new messages.
    await waitFor(() => expect(before).not.toBeInTheDocument());
    expect(await screen.findByText(WELCOME)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("applies the app after the user has read what it will do, and says what became of each part", async () => {
    const applied: unknown[] = [];
    server.use(
      http.post(`${DETAIL_URL}apply/`, async ({ request }) => {
        applied.push(await request.clone().json());
      }),
      ...handlers([projectRow], {
        ...detail,
        manifests: [
          ...detail.manifests,
          { ...detail.manifests[0], path: "src/a.yaml", kind: "LLMClient", name: "clinic_assistant", state: "new" },
          { ...detail.manifests[0], path: "src/b.yaml", name: "clinic_done", state: "applied" },
        ],
      }),
    );
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Apply" }));
    const dialog = within(screen.getByRole("dialog", { name: "Apply this app" }));
    expect(dialog.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "clinic_dosage GuardrailChanged",
      "clinic_assistant LLMClientNew",
    ]);
    expect(dialog.getByText(/needs 1 password or key/)).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "OK" }));
    expect(await dialog.findByText("Your app is on the platform.")).toBeInTheDocument();
    expect(dialog.getByRole("link", { name: "Try it in the workbench" })).toHaveAttribute(
      "href",
      expect.stringContaining("/workbench/"),
    );
    expect(applied).toEqual([{ manifests: ["src/frontoffice/guardrails/dosage.yaml", "src/a.yaml"] }]);
  });

  it("says why a part of the app could not be applied", async () => {
    const result = { path: "x", kind: "Guardrail", url: "" };
    let results: object[] = [
      { ...result, name: "one", status: "failed", message: "You already have one." },
      { ...result, path: "y", name: "two", status: "skipped", message: "" },
    ];
    server.use(
      http.post(`${DETAIL_URL}apply/`, () => HttpResponse.json({ results })),
      ...handlers(),
    );
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(await screen.findByText("Some of your app could not be applied.")).toBeInTheDocument();
    expect(screen.getByText("You already have one.")).toBeInTheDocument();
    expect(screen.getByText("Not applied")).toBeInTheDocument();
    const close = () => within(screen.getByRole("dialog")).getAllByRole("button", { name: "Close" })[0];
    await user.click(close());
    results = [];
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(await screen.findByText("There was nothing left to apply.")).toBeInTheDocument();
  });

  it("says when there is nothing to apply", async () => {
    const [manifest] = detail.manifests;
    for (const [manifests, text] of [
      [[], /nothing to apply yet/],
      [[{ ...manifest, state: "applied" as const }], /on the platform already/],
    ] as const) {
      server.use(...handlers([projectRow], { ...detail, manifests: [...manifests] }));
      const props = { sessionContext, projectId: project.id, onClose: vi.fn(), onOpen: vi.fn() };
      const { unmount } = render(<AppBuilderProject {...props} />);
      await userEvent.click(await screen.findByRole("button", { name: "Apply" }));
      expect(screen.getByText(text)).toBeInTheDocument();
      unmount();
    }
  });

  it("explains the git commands, which need a folder on the user's computer", async () => {
    server.use(...handlers());
    const { user } = await openProject();
    expect(screen.getByText("No folder connected")).toBeInTheDocument();
    for (const [command, text] of [
      ["Commit", /saves a version/],
      ["Push", /sends your commits/],
      ["Pull", /gets the commits/],
    ] as const) {
      await user.click(screen.getByRole("button", { name: command }));
      const dialog = within(screen.getByRole("dialog", { name: command }));
      expect(dialog.getByText(text)).toBeInTheDocument();
      expect(dialog.getByText(/connect a folder there first/)).toBeInTheDocument();
      await user.keyboard("{Escape}");
    }
    await user.click(screen.getByRole("button", { name: "Pull" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Connect a folder" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Your folder" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("button", { name: "Copy the command that connects the folder" }));
    expect(await navigator.clipboard.readText()).toBe(detail.folder.connectCommand);
  });

  it("says which model answers, and tells a person who may not change it whom to ask", async () => {
    server.use(...handlers());
    const { user } = await openProject();
    await user.click(await screen.findByRole("button", { name: "openai (admin) gpt-test" }));
    const dialog = within(screen.getByRole("dialog", { name: "The model that answers you" }));
    expect(dialog.getByText(/you can't change it yourself/)).toBeInTheDocument();
    expect(dialog.getByText("Ada Moreno")).toBeInTheDocument();
    expect(dialog.getByRole("link", { name: "support@example.com" })).toHaveAttribute(
      "href",
      "mailto:support@example.com",
    );
    expect(dialog.queryByText("Change it now")).not.toBeInTheDocument();
  });

  it("walks a person who may change the model through it", async () => {
    const manifestUrl = "/workbench/llm-clients/rMTA/manifest/";
    const llm = { ...detail.chat.llm, providerOwner: "", manifestUrl };
    server.use(...handlers([projectRow], { ...detail, chat: { ...detail.chat, llm } }));
    const { user } = await openProject();
    await user.click(await screen.findByRole("button", { name: "openai gpt-test" }));
    const dialog = within(screen.getByRole("dialog", { name: "The model that answers you" }));
    expect(dialog.getByRole("link", { name: "App Builder's manifest" })).toHaveAttribute("href", manifestUrl);
    expect(dialog.getByRole("link", { name: "The providers" })).toBeInTheDocument();
    expect(dialog.queryByText("Ada Moreno")).not.toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Copy the settings" }));
    expect(await navigator.clipboard.readText()).toContain("SMARTER_APP_APPBUILDER_MODEL=gpt-test");
  });

  it("explains the smarter command, and guides a person through installing it on macOS and Windows", async () => {
    server.use(...handlers());
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Connect a folder" }));
    // what it is and what it connects to come before the first step.
    const about = screen.getByRole("heading", { name: "What you are about to install, and why" });
    const first = screen.getByRole("heading", { name: "Open Terminal" });
    expect(about.compareDocumentPosition(first)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByText(/AWS CLI/)).toBeInTheDocument();
    expect(screen.getByText(`One address: ${window.location.host}`, { exact: false })).toBeInTheDocument();
    expect(screen.getByText("brew uninstall smarter")).toBeInTheDocument();
    expect(screen.getByText(/brew install smarter/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Windows" }));
    expect(screen.getByRole("heading", { name: "Open PowerShell as an administrator" })).toBeInTheDocument();
    expect(screen.getByText("choco install git smarter -y")).toBeInTheDocument();
    expect(screen.getByText(/open it again the ordinary way/)).toBeInTheDocument();
    expect(screen.queryByText(/brew/)).not.toBeInTheDocument();
  });

  it("makes an API key in the guide, and puts it in the command that saves it", async () => {
    server.use(
      http.post("/api/web/authtoken/keys/", () =>
        HttpResponse.json({ token: "0a1b2c", apiKey: { name: "My laptop" } }, { status: 201 }),
      ),
      ...handlers(),
    );
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Connect a folder" }));
    await user.click(screen.getByRole("button", { name: "Create key" }));
    await user.type(screen.getByLabelText("Name"), "My laptop{Enter}");
    const dialog = within(await screen.findByRole("dialog", { name: "Your new key: My laptop" }));
    expect(dialog.getByText(/^smarter configure .* --api_key 0a1b2c$/)).toBeInTheDocument();
  });

  it("gives a person who comes back the one command that they need", async () => {
    const isBack = { ...detail, folder: { ...detail.folder, name: "vaccine-assistant" } };
    server.use(...handlers([projectRow], isBack));
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Windows NT 10.0; Win64; x64)");
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Connect a folder" }));
    expect(screen.getByRole("heading", { name: "Connect vaccine-assistant again" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Windows" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Open PowerShell as an administrator")).not.toBeVisible();
  });

  it("shows the connected folder, and what isn't committed, pushed or pulled", async () => {
    server.use(...handlers([projectRow], { ...detail, folder: connectedFolder }));
    const { user } = await openProject();
    expect(screen.getByText("main, 2 files to commit, 2 to push, 1 to pull")).toBeInTheDocument();
    expect(screen.getByText(/1 file changed both here and in your folder/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "vaccine-assistant" }));
    expect(screen.getByRole("heading", { name: "Your folder is connected" })).toBeInTheDocument();
    expect(screen.getByText("Your app is in the folder vaccine-assistant on front-desk.")).toBeInTheDocument();
  });

  it("commits with a note, and shows what git says", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(`${DETAIL_URL}git/`, async ({ request }) => {
        bodies.push(await request.clone().json());
      }),
      ...handlers([projectRow], { ...detail, folder: { ...connectedFolder, computer: "" } }),
    );
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Commit" }));
    const dialog = within(screen.getByRole("dialog", { name: "Commit" }));
    expect(within(dialog.getByRole("list", { name: "Changed files" })).getAllByRole("listitem")).toHaveLength(2);
    // a commit needs a note.
    await user.click(dialog.getByRole("button", { name: "OK" }));
    expect(bodies).toEqual([]);
    await user.type(dialog.getByLabelText("What did you change, and why?"), " Add the assistant ");
    await user.click(dialog.getByRole("button", { name: "OK" }));
    expect(await screen.findByText("Done.")).toBeInTheDocument();
    expect(screen.getByText("[main 1f2e3d4] Add the assistant")).toBeInTheDocument();
    expect(bodies).toEqual([{ command: "commit", message: "Add the assistant" }]);
  });

  it("says why git could not do it", async () => {
    const problem = { succeeded: false, message: "git reported a problem.", output: "rejected" };
    const page = { ...detail, folder: { ...connectedFolder, computer: "", changes: [] } };
    server.use(
      http.post(`${DETAIL_URL}git/`, () => HttpResponse.json(problem), { once: true }),
      http.post(`${DETAIL_URL}git/`, () =>
        HttpResponse.json({ error: "Your folder isn't connected." }, { status: 409 }),
      ),
      ...handlers([projectRow], page),
    );
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "vaccine-assistant" }));
    expect(screen.getByText("Your app is in the folder vaccine-assistant.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Commit" }));
    expect(screen.getByText("Nothing changed since the last commit.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Push" }));
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(await screen.findByText("git reported a problem.")).toBeInTheDocument();
    expect(screen.getByText("rejected")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Pull" }));
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Your folder isn't connected.");
  });

  it("resizes the windows", async () => {
    server.use(...handlers());
    const { user } = await openProject();
    for (const name of ["Resize the chat", "Resize the side bar"]) {
      const separator = screen.getByRole("separator", { name });
      const before = Number(separator.getAttribute("aria-valuenow"));
      separator.focus();
      await user.keyboard("{ArrowLeft}");
      expect(Number(separator.getAttribute("aria-valuenow"))).toBeLessThan(before);
    }
  });

  it("renames the app", async () => {
    const names: string[] = [];
    server.use(
      http.post(`${DETAIL_URL}rename/`, async ({ request }) => {
        const body = (await request.clone().json()) as { name: string };
        names.push(body.name);
      }),
      ...handlers(),
    );
    const { user } = await openProject();
    await user.click(screen.getByRole("button", { name: "Rename" }));
    const dialog = within(screen.getByRole("dialog", { name: "Rename this app" }));
    const input = dialog.getByLabelText("Name");
    await user.clear(input);
    // an app keeps its name when the new one is empty.
    await user.click(dialog.getByRole("button", { name: "OK" }));
    expect(names).toEqual([]);
    await user.type(input, "Vet line");
    await user.click(dialog.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(names).toEqual(["Vet line"]);
  });

  it("deletes the app after a warning, then leaves", async () => {
    server.use(...handlers());
    const { user, onClose } = await openProject();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete this app?" }));
    expect(dialog.getByText(/its conversation, its files, its design/)).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it("keeps a dialog open with the server's message when it refuses", async () => {
    server.use(...actionErrorHandlers, ...handlers());
    const { user, onClose } = await openProject();
    for (const action of ["Rename", "Forget", "Delete", "Apply"]) {
      await user.click(screen.getByRole("button", { name: action }));
      const dialog = within(screen.getByRole("dialog"));
      await user.click(dialog.getByRole("button", { name: "OK" }));
      expect(await dialog.findByRole("alert")).toHaveTextContent("App Builder is not available.");
      await user.click(dialog.getByRole("button", { name: "Cancel" }));
    }
    expect(onClose).not.toHaveBeenCalled();
  });

  it("offers the way back when the app doesn't load", async () => {
    server.use(...errorHandlers);
    const onClose = vi.fn();
    render(
      <AppBuilderProject sessionContext={sessionContext} projectId="missing" onClose={onClose} onOpen={vi.fn()} />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("The app failed to load: App Builder is not available.");
    await userEvent.click(screen.getByRole("button", { name: "All apps" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("App Builder's team", () => {
  it("shows its plan beside the conversation", async () => {
    server.use(
      http.post(DETAIL_URL, () => HttpResponse.json({ ...detail, team })),
      ...handlers([projectRow]),
    );
    await openProject();
    const plan = within(screen.getByRole("complementary", { name: "App Builder's team" }));
    expect(plan.getByText("Write the guardrail on doses")).toBeInTheDocument();
    expect(plan.getByRole("button", { name: "Stop the team" })).toBeEnabled();
  });
});
