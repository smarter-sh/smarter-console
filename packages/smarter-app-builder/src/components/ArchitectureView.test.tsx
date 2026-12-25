import { SmarterQueryProvider } from "@smarter/common";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ArchitectureView } from "@/components/ArchitectureView";
import { Editor } from "@/components/Editor";
import { architecture, detail, emptyArchitecture, project, sessionContext } from "@/mocks/fixtures";
import { DETAIL_URL } from "@/mocks/handlers";
import { server } from "@test/server";

function show() {
  render(
    <SmarterQueryProvider>
      <ArchitectureView sessionContext={sessionContext} projectId={project.id} updatedAt="now" />
    </SmarterQueryProvider>,
  );
}

describe("ArchitectureView", () => {
  it("shows the app's resources, with what the platform has of each, and reads them again", async () => {
    let answers = 0;
    server.use(
      http.post(`${DETAIL_URL}architecture/`, () => {
        answers += 1;
        return HttpResponse.json(architecture);
      }),
    );
    show();
    const tree = await screen.findByRole("list", { name: "What this app is built from" });
    const card = (name: string) => within(tree).getByRole("article", { name });
    expect(card("Guardrail clinic_dosage")).toHaveTextContent("Changed");
    expect(card("Secret clinic_api_key")).toHaveTextContent("Not found");
    expect(card("TLS certificate clinic.example.com")).toHaveTextContent("In progress");
    expect(card("MariaDB database app_clinic_visits")).toHaveTextContent("1.5 MB of 100 MB");
    await userEvent.click(screen.getByRole("button", { name: "Reload" }));
    await vi.waitFor(() => expect(answers).toBe(2));
  });

  it("says why an app has no resources yet, and what went wrong", async () => {
    server.use(http.post(`${DETAIL_URL}architecture/`, () => HttpResponse.json(emptyArchitecture)));
    show();
    expect(await screen.findByText(/appear here as App Builder writes/)).toBeInTheDocument();
  });

  it("shows an error", async () => {
    server.use(http.post(`${DETAIL_URL}architecture/`, () => HttpResponse.json({ error: "No." }, { status: 503 })));
    show();
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("opens in the editor, in place of the picture's text", async () => {
    server.use(http.post(`${DETAIL_URL}architecture/`, () => HttpResponse.json(architecture)));
    const editor = (openFiles: string[], onSelect = vi.fn()) => (
      <SmarterQueryProvider>
        <Editor
          sessionContext={sessionContext}
          detail={detail}
          openFiles={openFiles}
          selected={openFiles[0] ?? ""}
          onSelect={onSelect}
          onClose={vi.fn()}
          onView={vi.fn()}
        />
      </SmarterQueryProvider>
    );
    const onSelect = vi.fn();
    const { rerender } = render(editor([], onSelect));
    await userEvent.click(screen.getByRole("button", { name: "Open the architecture" }));
    expect(onSelect).toHaveBeenCalledWith("docs/ARCHITECTURE.svg");
    rerender(editor(["docs/ARCHITECTURE.svg"]));
    expect(await screen.findByRole("article", { name: "LLMClient clinic_assistant" })).toBeInTheDocument();
  });
});
