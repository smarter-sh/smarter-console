import { SmarterQueryProvider } from "@smarter/common";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { FileView } from "@/components/FileView";
import { project, sessionContext } from "@/mocks/fixtures";
import { server } from "@test/server";

// jsdom can't lay out the svg that mermaid renders.
vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    parse: vi.fn(async () => ({ diagramType: "flowchart-v2" })),
    render: vi.fn(async () => ({ svg: '<svg xmlns="http://www.w3.org/2000/svg"><text>Price list</text></svg>' })),
  },
}));

describe("FileView", () => {
  it("draws a document's diagrams, and shows the code of one", async () => {
    const content = "# The clinic\n\n```mermaid\nflowchart LR\n  a[Visitor] --> b[Price list]\n```\n";
    server.use(http.post("*/file/", () => HttpResponse.json({ path: "docs/Design.md", content })));
    render(
      <SmarterQueryProvider>
        <FileView
          sessionContext={sessionContext}
          projectId={project.id}
          updatedAt="now"
          path="docs/Design.md"
          applyError=""
        />
      </SmarterQueryProvider>,
    );
    const diagram = await screen.findByRole("figure", { name: "Diagram" });
    expect(diagram).toHaveTextContent("Price list");
    await userEvent.click(screen.getByRole("button", { name: "Show the diagram's code" }));
    expect(diagram).not.toBeVisible();
  });

  it.each([
    ["001-create_visits.sql", "CREATE TABLE visits (id INT);", "CREATE", "code-keyword"],
    ["package.json", '{ "name": "clinic" }', '"name"', "code-key"],
  ])("colors %s", async (path, content, token, className) => {
    server.use(http.post("*/file/", () => HttpResponse.json({ path, content })));
    render(
      <SmarterQueryProvider>
        <FileView sessionContext={sessionContext} projectId={project.id} updatedAt="now" path={path} applyError="" />
      </SmarterQueryProvider>,
    );
    expect(await screen.findByText(token)).toHaveClass(className);
  });
});
