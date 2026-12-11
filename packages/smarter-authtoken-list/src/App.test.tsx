import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { ownedObjects, sessionContext, sharedObjects } from "@/mocks/fixtures";
import { listErrorHandlers, listHandlers } from "@/mocks/handlers";
import { apiKeyHandlers, apiKeyList, apiKeys, createdApiKey } from "@test/apiKeys";
import { resourceDetailHandler } from "@test/resourceDetail";
import { recordRequestPaths, resourceReportHandlers } from "@test/resourceReports";
import { server } from "@test/server";

import App from "@/App";

describe("App", () => {
  // the list keeps the open detail in the page's url, from which the next test's list would open it again.
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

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

  it("shows an API key's usage reports and history, from its kind's reports api", async () => {
    const paths = recordRequestPaths();
    server.use(...listHandlers(), resourceDetailHandler(), ...resourceReportHandlers("apikey"));
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByText(ownedObjects[0].name));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    await user.click(detail.getByRole("tab", { name: /Reports/ }));
    expect(await detail.findByRole("button", { name: /^Usage by period/ })).toBeInTheDocument();
    await user.click(detail.getByRole("tab", { name: /History/ }));
    expect(await detail.findByText("3 requests shown")).toBeInTheDocument();
    expect(paths).toContainEqual(
      expect.stringMatching(new RegExp(`^/api/web/authtoken/reports/usage/${ownedObjects[0].id}/`)),
    );
    expect(paths).toContainEqual(
      expect.stringMatching(new RegExp(`^/api/web/authtoken/reports/history/${ownedObjects[0].id}/`)),
    );
  });

  it("opens the usage summary of every API key from the list's API key usage button", async () => {
    server.use(...listHandlers(), ...resourceReportHandlers("apikey"));
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByRole("button", { name: "API key usage" }));
    const dialog = within(await screen.findByRole("dialog", { name: "API key usage" }));
    expect(await dialog.findByRole("row", { name: /old_bot/ })).toHaveTextContent("Never");
  });

  it("shows the api's error", async () => {
    server.use(...listErrorHandlers);
    render(<App sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
