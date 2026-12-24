/** App Builder's pages, /app-builder and /app-builder/:id, in the console's frame. */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { handlers } from "@smarter/app-builder/mocks";
import { dashboardHandlers } from "@smarter/dashboard/mocks";

import { server } from "@test/server";

import App from "@/App";
import { userSessionHandler } from "@/mocks/handlers";
import { routes } from "@/router";

beforeEach(() => {
  server.use(...dashboardHandlers, userSessionHandler, ...handlers());
});

describe("App Builder's pages", () => {
  it("opens the app that was worked on last, lists every app, and opens one", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(routes, { initialEntries: ["/app-builder/"] });
    render(<App router={router} />);
    expect(await screen.findByRole("region", { name: "Vaccine Assistant" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/app-builder/rMTAwx");
    const sidebar = within(screen.getByRole("navigation", { name: "Main" }));
    expect(sidebar.getByRole("link", { name: "App Builder" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "All apps" }));
    expect(await screen.findByRole("button", { name: "New app" })).toBeInTheDocument();
    expect(router.state.location.pathname + router.state.location.search).toBe("/app-builder?show=all");
    await user.click(await screen.findByRole("button", { name: "Vaccine Assistant" }));
    expect(await screen.findByRole("region", { name: "Vaccine Assistant" })).toBeInTheDocument();
  });
});
