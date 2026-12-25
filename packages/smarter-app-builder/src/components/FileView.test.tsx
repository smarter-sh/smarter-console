import { SmarterQueryProvider } from "@smarter/common";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { FileView } from "@/components/FileView";
import { project, sessionContext } from "@/mocks/fixtures";
import { server } from "@test/server";

describe("FileView", () => {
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
