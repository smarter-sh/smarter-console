import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ownedObjects, sessionContext, sharedObjects } from "@/mocks/fixtures";
import { listErrorHandlers, listHandlers } from "@/mocks/handlers";
import { apiKeyHandlers, apiKeyList, apiKeys } from "@test/apiKeys";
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

    await user.click(screen.getByRole("button", { name: "Shared AuthTokens" }));
    expect(await screen.findByRole("row", { name: new RegExp(sharedObjects[0].name) })).toBeInTheDocument();
  });

  it("opens an authtoken's detail when its row is chosen", async () => {
    server.use(...listHandlers(), resourceDetailHandler());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByText(ownedObjects[0].name));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    expect(detail.getByRole("heading", { name: "Status" })).toBeInTheDocument();
    await user.click(detail.getByRole("tab", { name: /Dependencies/ }));
    expect(await detail.findByText("stackademy")).toBeInTheDocument();
  });

  it("shows an API key's usage and budgets in its Usage & Budgets tab", async () => {
    server.use(...listHandlers(), resourceDetailHandler(), ...apiKeyHandlers({ ...apiKeyList, objects: [apiKeys[0]] }));
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) }));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    await user.click(detail.getByRole("tab", { name: /Usage & Budgets/ }));
    expect(await detail.findByRole("meter", { name: "daily_five_dollars" })).toBeInTheDocument();
    expect(detail.queryByRole("button", { name: "Create key" })).not.toBeInTheDocument();
  });

  it("shows the api's error", async () => {
    server.use(...listErrorHandlers);
    render(<App sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
