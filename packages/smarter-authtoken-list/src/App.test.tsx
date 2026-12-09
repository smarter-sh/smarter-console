import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ownedObjects, sessionContext, sharedObjects } from "@/mocks/fixtures";
import { listErrorHandlers, listHandlers } from "@/mocks/handlers";
import { apiKeyHandlers, apiKeyList, apiKeys, createdApiKey } from "@test/apiKeys";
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

  it("issues a key that may call the whole api with the list's Create key button, then lists it", async () => {
    server.use(...listHandlers(), ...apiKeyHandlers());
    const requested: unknown[] = [];
    server.events.on("request:start", async ({ request }) => {
      if (request.method === "POST" && new URL(request.url).pathname.endsWith("/keys/")) {
        requested.push(await request.clone().json());
      }
    });
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);
    await screen.findByRole("row", { name: new RegExp(ownedObjects[0].name) });
    await user.click(screen.getByRole("button", { name: "Create key" }));
    const dialog = within(screen.getByRole("dialog", { name: "Create an API key" }));
    await user.type(dialog.getByLabelText("Name"), "new_key");
    await user.type(dialog.getByLabelText("Tags"), "ci");
    await user.click(dialog.getByRole("button", { name: "OK" }));
    const reveal = within(await screen.findByRole("dialog", { name: "Your new key: new_key" }));
    expect(reveal.getByText(createdApiKey.token)).toBeInTheDocument();
    expect(requested).toEqual([expect.objectContaining({ name: "new_key", tags: ["ci"], resourceScope: "" })]);
  });

  it("shows the api's error", async () => {
    server.use(...listErrorHandlers);
    render(<App sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
