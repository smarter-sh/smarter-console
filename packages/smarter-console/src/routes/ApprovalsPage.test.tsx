/** The Approvals page, /llm-tools/approvals, in the console's frame. */
import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { dashboardHandlers } from "@smarter/dashboard/mocks";
import { handlers } from "@smarter/tool-call-approvals/mocks";

import { server } from "@test/server";

import App from "@/App";
import { userSessionHandler } from "@/mocks/handlers";
import { routes } from "@/router";

function mountAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  return router;
}

beforeEach(() => {
  server.use(...dashboardHandlers);
});

describe("the Approvals page", () => {
  it("lists the tool calls that wait, and the sidebar marks Approvals", async () => {
    server.use(userSessionHandler, ...handlers());
    mountAt("/llm-tools/approvals/");
    expect(await screen.findByRole("row", { name: /get_weather_alerts/ })).toBeInTheDocument();
    const sidebar = within(screen.getByRole("navigation", { name: "Main" }));
    expect(sidebar.getByRole("link", { name: "Approvals" })).toHaveAttribute("aria-current", "page");
  });
});
