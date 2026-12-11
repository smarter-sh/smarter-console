import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { ownedObjects, sessionContext, sharedObjects } from "@/mocks/fixtures";
import { listErrorHandlers, listHandlers } from "@/mocks/handlers";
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

    await user.click(screen.getByRole("button", { name: "Shared Custom Domains" }));
    expect(await screen.findByRole("row", { name: new RegExp(sharedObjects[0].name) })).toBeInTheDocument();
  });

  it("opens a custom domain's detail when its row is chosen", async () => {
    server.use(...listHandlers(), resourceDetailHandler());
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByText(ownedObjects[0].name));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    expect(detail.getByRole("heading", { name: "DNS records" })).toBeInTheDocument();
    await user.click(detail.getByRole("tab", { name: /Dependencies/ }));
    expect(await detail.findByText("stackademy")).toBeInTheDocument();
  });

  it("shows a custom domain's usage reports and history, from its kind's reports api", async () => {
    const paths = recordRequestPaths();
    server.use(...listHandlers(), resourceDetailHandler(), ...resourceReportHandlers("customdomain"));
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByText(ownedObjects[0].name));
    const detail = within(await screen.findByRole("dialog", { name: ownedObjects[0].name }));
    await user.click(detail.getByRole("tab", { name: /Reports/ }));
    expect(await detail.findByRole("button", { name: /^Usage by period/ })).toBeInTheDocument();
    await user.click(detail.getByRole("tab", { name: /History/ }));
    expect(await detail.findByText("3 requests shown")).toBeInTheDocument();
    expect(paths).toContainEqual(
      expect.stringMatching(new RegExp(`^/api/web/customdomain/reports/usage/${ownedObjects[0].id}/`)),
    );
    expect(paths).toContainEqual(
      expect.stringMatching(new RegExp(`^/api/web/customdomain/reports/history/${ownedObjects[0].id}/`)),
    );
  });

  it("opens the usage summary of every custom domain from the list's Custom Domain usage button", async () => {
    server.use(...listHandlers(), ...resourceReportHandlers("customdomain"));
    const user = userEvent.setup();
    render(<App sessionContext={sessionContext} />);

    await user.click(await screen.findByRole("button", { name: "Custom Domain usage" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Custom Domain usage" }));
    expect(await dialog.findByRole("row", { name: /old_bot/ })).toHaveTextContent("Never");
  });

  it("shows the api's error", async () => {
    server.use(...listErrorHandlers);
    render(<App sessionContext={sessionContext} />);
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
