import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PROXIES_API_URL, sessionContext } from "@/mocks/fixtures";
import { proxiesHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import App from "@/App";

vi.mock("@monaco-editor/react", async () => await import("@/mocks/MonacoEditor"));

describe("App", () => {
  it("has no Server Logs tab without a log stream url", async () => {
    server.use(...proxiesHandlers);
    render(<App sessionContext={sessionContext} defaultTemplateId={1} proxiesApiUrl={PROXIES_API_URL} />);
    expect(await screen.findByRole("option", { name: "anthropic" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Request", "Response"]);
  });
});
