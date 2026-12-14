import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ownedObjects, sessionContext, sharedObjects } from "@/mocks/fixtures";
import { customDomainHandlers, listErrorHandlers, listHandlers, usageHandlers } from "@/mocks/handlers";
import { apiKeyHandlers } from "@test/apiKeys";
import { resourceDetailHandler } from "@test/resourceDetail";
import { diagramHandlers, proxyPath } from "@test/diagrams";
import { server } from "@test/server";

import App from "@/App";

describe("App", () => {
  it("lists your own, and those shared with you", async () => {
    server.use(...listHandlers());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    expect(await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: new RegExp(sharedObjects[0].name) })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Shared Proxies" }));
    expect(await screen.findByRole("row", { name: new RegExp(sharedObjects[0].name) })).toBeInTheDocument();
  });

  it("opens a proxy's detail when its row is chosen", async () => {
    server.use(...listHandlers(), resourceDetailHandler(), ...customDomainHandlers());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByText(ownedObjects[0].name));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    expect(detail.getByRole("heading", { name: "Forwarding" })).toBeInTheDocument();
    await user.click(detail.getByRole("tab", { name: /Dependencies/ }));
    expect(await detail.findByText("stackademy")).toBeInTheDocument();
  });

  it("shows a proxy's API keys in its API Keys tab", async () => {
    server.use(...listHandlers(), resourceDetailHandler(), ...apiKeyHandlers(), ...customDomainHandlers());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) }));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    await user.click(detail.getByRole("tab", { name: /API Keys/ }));
    expect(await detail.findByRole("heading", { name: "production_backend" })).toBeInTheDocument();
    expect(detail.getByRole("button", { name: "Create key" })).toBeInTheDocument();
  });

  it("shows what a proxy's guardrails and budgets do to a request", async () => {
    server.use(
      ...listHandlers(),
      resourceDetailHandler(),
      ...customDomainHandlers(),
      ...diagramHandlers({ path: proxyPath }),
    );
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) }));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    await user.click(detail.getByRole("tab", { name: "Guardrails" }));
    expect(await detail.findByText("An app sends a request")).toBeInTheDocument();
    await user.click(detail.getByRole("tab", { name: "Budgets" }));
    expect(await detail.findByText("chat_daily")).toBeInTheDocument();
  });

  it("shows a proxy's usage in its Reports tab", async () => {
    server.use(...listHandlers(), resourceDetailHandler(), ...usageHandlers(), ...customDomainHandlers());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) }));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    const tabNames = detail.getAllByRole("tab").map((tab) => tab.textContent?.trim());
    expect(tabNames).toEqual(expect.arrayContaining(["Details", "Reports", "API Keys", "History", "Example"]));
    await user.click(detail.getByRole("tab", { name: /Reports/ }));
    const byApiKey = await detail.findByRole("button", { name: /^Usage by API key/ });
    await vi.waitFor(() => expect(byApiKey).toBeEnabled());
    await user.click(byApiKey);
    await user.click(detail.getByRole("button", { name: "Run report" }));
    const report = within(await detail.findByRole("article", { name: "Usage by API key" }));
    expect(report.getByRole("group", { name: "Requests" })).toHaveTextContent("30");
    expect(report.getByText("production_backend")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...listErrorHandlers);
    render(<App sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
