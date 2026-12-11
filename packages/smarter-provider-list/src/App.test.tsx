import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ownedObjects, sessionContext, sharedObjects } from "@/mocks/fixtures";
import { listErrorHandlers, listHandlers, usageHandlers } from "@/mocks/handlers";
import { resourceDetailHandler } from "@test/resourceDetail";
import { server } from "@test/server";

import App from "@/App";

describe("App", () => {
  it("lists your own, and those shared with you", async () => {
    server.use(...listHandlers());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    expect(await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: new RegExp(sharedObjects[0].name) })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Shared Providers" }));
    expect(await screen.findByRole("row", { name: new RegExp(sharedObjects[0].name) })).toBeInTheDocument();
  });

  it("opens a provider's detail when its row is chosen", async () => {
    server.use(...listHandlers(), resourceDetailHandler());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByText(ownedObjects[0].name));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    expect(detail.getByRole("heading", { name: "Connectivity" })).toBeInTheDocument();
    await user.click(detail.getByRole("tab", { name: /Dependencies/ }));
    expect(await detail.findByText("stackademy")).toBeInTheDocument();
  });

  it("shows a provider's usage in its Reports tab", async () => {
    server.use(...listHandlers(), resourceDetailHandler(), ...usageHandlers());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) }));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    const tabNames = detail.getAllByRole("tab").map((tab) => tab.textContent?.trim());
    expect(tabNames).toEqual(expect.arrayContaining(["Details", "Reports"]));
    await user.click(detail.getByRole("tab", { name: /Reports/ }));
    const bySource = await detail.findByRole("button", { name: /^Usage by source/ });
    await vi.waitFor(() => expect(bySource).toBeEnabled());
    await user.click(bySource);
    await user.click(detail.getByRole("button", { name: "Run report" }));
    const report = within(await detail.findByRole("article", { name: "Usage by source" }));
    expect(report.getByRole("group", { name: "Calls" })).toHaveTextContent("30");
    expect(report.getByText("support_bot (LLMClient)")).toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...listErrorHandlers);
    render(<App sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
