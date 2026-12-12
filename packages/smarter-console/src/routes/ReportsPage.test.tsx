/** The Reports page, /dashboard/reports: what to report on, a resource of it, and its reports, in the console's frame. */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { handlers as accountReportHandlers } from "@smarter/account-reports/mocks";
import { usageHandlers as cliUsageHandlers } from "@smarter/cli-reports/mocks";
import { dashboardHandlers } from "@smarter/dashboard/mocks";
import { handlers as guardrailReportHandlers } from "@smarter/guardrail-reports/mocks";
import { reportHandlers as llmhostReportHandlers } from "@smarter/llmhost-list/mocks";
import {
  modelCostDetailHandlers,
  modelCostsHandlers,
  usageHandlers as providerUsageHandlers,
} from "@smarter/provider-list/mocks";
import { usageHandlers as proxyUsageHandlers } from "@smarter/proxy-list/mocks";

import { recordRequestPaths, resourceReportErrorHandlers, resourceReportHandlers } from "@test/resourceReports";
import { server } from "@test/server";

import App from "@/App";
import { LIST_API_URLS } from "@/lib/reports";
import { userSession } from "@/mocks/fixtures";
import { sessionHandler, userSessionHandler } from "@/mocks/handlers";
import { routes } from "@/router";

function mountAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  return router;
}

const proxySession = { ...userSession, flags: { ...userSession.flags, proxy: true } };

/** A list api's page of objects, by id and name. */
function listHandler(url: string, objects: { id: unknown; name: unknown }[]) {
  return http.get(url, () => HttpResponse.json({ objects }));
}

/** Chooses a report of the menu, once the range has loaded, and runs it. */
async function runReport(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const choice = await screen.findByRole("button", { name });
  await vi.waitFor(() => expect(choice).toBeEnabled());
  await user.click(choice);
  await user.click(screen.getByRole("button", { name: "Run report" }));
}

/** The gallery's search, which is there only before a report is chosen. */
function gallerySearch() {
  return screen.findByRole("searchbox", { name: "Find a report" });
}

/** The names of the gallery's reports, by section. */
function galleryReports() {
  const reports: Record<string, string[]> = {};
  for (const section of within(screen.getByRole("main")).queryAllByRole("region")) {
    const heading = within(section).queryByRole("heading", { level: 3 });
    if (!heading?.textContent) continue;
    const links = within(section).getAllByRole("link");
    reports[heading.textContent] = links.map((link) => link.getAttribute("aria-label") ?? "");
  }
  return reports;
}

/** Opens a report from the gallery. */
async function openReport(user: ReturnType<typeof userEvent.setup>, name: string) {
  await gallerySearch();
  await user.click(within(screen.getByRole("main")).getByRole("link", { name }));
}

function resourceMenu() {
  return screen.findByRole("combobox", { name: "Resource" });
}

beforeEach(() => {
  server.use(...dashboardHandlers);
});

describe("the Reports page", () => {
  it("is the Workbench's last item, and shows every report in sections, with the question that it answers", async () => {
    server.use(sessionHandler(proxySession));
    mountAt("/dashboard/reports");
    await gallerySearch();
    const sidebar = within(screen.getByRole("navigation", { name: "Main" }));
    expect(sidebar.getByRole("link", { name: "Reports" })).toHaveAttribute("aria-current", "page");
    // the most important section first, and the most used report of each first.
    expect(Object.entries(galleryReports())).toEqual([
      ["Costs", ["Providers", "Proxies", "Model costs", "Budgets"]],
      ["Security", ["API Keys", "Guardrails", "Credentials"]],
      [
        "Applications and tools",
        [
          "LLMClients",
          "LLM Tools",
          "Smarter CLI",
          "MCP Clients",
          "Custom Domains",
          "Extensions",
          "Vectorsearches",
          "Vectorstores",
        ],
      ],
      ["People", ["Accounts", "Users", "Class progress"]],
      ["Health", ["Errors", "Latency", "LLMHosts"]],
    ]);
    const errors = within(screen.getByRole("main")).getByRole("link", { name: "Errors" });
    expect(errors).toHaveAttribute("href", "/dashboard/reports?kind=errors");
    expect(errors).toHaveAccessibleDescription("Which requests failed, for whom, and why?");
  });

  it("finds a report by what the user wants to know, and opens the first one on Enter", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports");
    const search = await gallerySearch();
    await user.type(search, "SLOW");
    expect(galleryReports()).toEqual({ Health: ["Latency"] });
    await user.type(search, "{Enter}");
    expect(router.state.location.search).toBe("?kind=latency");
    expect(await screen.findByRole("article", { name: "Latency of prompts" })).toBeInTheDocument();
  });

  it("says when no report matches, and shows them all again", async () => {
    server.use(userSessionHandler);
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports");
    await user.type(await gallerySearch(), "zebra{Enter}");
    expect(router.state.location.search).toBe("");
    expect(galleryReports()).toEqual({});
    expect(screen.getByText(/No report matches “zebra”/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show every report" }));
    expect(Object.keys(galleryReports())).toHaveLength(5);
  });

  it("goes from a report to another of its section, and back to every report", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports?kind=errors");
    const section = within(await screen.findByRole("navigation", { name: "Reports: Health" }));
    expect(section.getAllByRole("link").map((link) => link.textContent)).toEqual(["Errors", "Latency", "LLMHosts"]);
    expect(section.getByRole("link", { name: "Errors" })).toHaveAttribute("aria-current", "page");
    await user.click(section.getByRole("link", { name: "Latency" }));
    expect(router.state.location.search).toBe("?kind=latency");
    expect(screen.getByRole("heading", { level: 2, name: "Latency" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Every report" }));
    expect(router.state.location.search).toBe("");
    expect(await gallerySearch()).toBeInTheDocument();
  });

  it("shows a kind's summary, then a resource's reports", async () => {
    server.use(userSessionHandler, ...resourceReportHandlers("llmclient"));
    const router = mountAt("/dashboard/reports");
    const user = userEvent.setup();
    await openReport(user, "LLMClients");
    expect(router.state.location.search).toBe("?kind=llmclient");
    expect(await screen.findByRole("article", { name: "LLMClients usage" })).toBeInTheDocument();
    const menu = await resourceMenu();
    await vi.waitFor(() => expect(menu).toBeEnabled());
    const names = within(menu)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(names).toEqual(["All (summary)", "old_bot", "sales_bot", "support_bot"]);
    await user.selectOptions(menu, "12");
    expect(router.state.location.search).toBe("?kind=llmclient&id=12");
    expect(await screen.findByRole("button", { name: /^Usage by source/ })).toBeInTheDocument();
    await user.selectOptions(await resourceMenu(), "");
    expect(router.state.location.search).toBe("?kind=llmclient");
  });

  it("opens a resource's reports from its name in the summary", async () => {
    server.use(userSessionHandler, ...resourceReportHandlers("llmclient"));
    const router = mountAt("/dashboard/reports?kind=llmclient");
    await userEvent.click(await screen.findByRole("button", { name: "support_bot" }));
    expect(router.state.location.search).toBe("?kind=llmclient&id=12");
    expect(await screen.findByRole("button", { name: /^Usage by source/ })).toBeInTheDocument();
  });

  it("opens a linked resource that the menu doesn't list", async () => {
    server.use(userSessionHandler, ...resourceReportHandlers("mcpclient"));
    mountAt("/dashboard/reports?kind=mcpclient&id=99");
    const menu = await resourceMenu();
    await vi.waitFor(() => expect(menu).toHaveValue("99"));
    expect(within(menu).getByRole("option", { name: "99" })).toBeInTheDocument();
  });

  it("shows a Provider's reports", async () => {
    server.use(
      userSessionHandler,
      listHandler(LIST_API_URLS.provider, [
        { id: 7, name: "openai" },
        { id: 3, name: "anthropic" },
        { id: "bad", name: 1 },
      ]),
      ...providerUsageHandlers(),
    );
    const paths = recordRequestPaths();
    mountAt("/dashboard/reports?kind=provider");
    expect(await screen.findByText("Choose one to see its reports.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Resource" })).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "openai" }));
    const menu = await resourceMenu();
    expect(menu).toHaveValue("7");
    const names = within(menu)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(names).toEqual(["All", "anthropic", "openai"]);
    await runReport(user, /^Usage by period/);
    await vi.waitFor(() =>
      expect(paths.some((path) => path.startsWith("/api/web/provider/reports/usage/7/"))).toBe(true),
    );
  });

  it("shows a Proxy's reports", async () => {
    server.use(
      sessionHandler(proxySession),
      listHandler(LIST_API_URLS.proxy, [{ id: 4, name: "passthrough" }]),
      ...proxyUsageHandlers(),
    );
    const paths = recordRequestPaths();
    mountAt("/dashboard/reports?kind=proxy&id=4");
    await runReport(userEvent.setup(), /^Usage by period/);
    await vi.waitFor(() => expect(paths.some((path) => path.startsWith("/api/web/proxy/reports/usage/4/"))).toBe(true));
  });

  it("shows the cli's reports, without a resource", async () => {
    server.use(userSessionHandler, ...cliUsageHandlers());
    mountAt("/dashboard/reports?kind=cli&id=1");
    expect(await screen.findByRole("button", { name: /^Activity by period/ })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Resource" })).not.toBeInTheDocument();
  });

  it("shows the guardrails, a guardrail's detail and the events to review in its query string", async () => {
    server.use(userSessionHandler, ...guardrailReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports");
    await openReport(user, "Guardrails");
    expect(router.state.location.search).toBe("?kind=guardrails");
    expect(screen.queryByRole("combobox", { name: "Resource" })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "mask_pii" }));
    expect(router.state.location.search).toBe("?kind=guardrails&id=1");
    expect(await screen.findByRole("article", { name: "mask_pii" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the guardrails/ }));
    await user.click(await screen.findByRole("button", { name: "Events awaiting review" }));
    expect(router.state.location.search).toBe("?kind=guardrails&id=awaiting");
    expect(await screen.findByText("2 events shown")).toBeInTheDocument();
  });

  it("offers the guardrails only when they are enabled", async () => {
    server.use(sessionHandler({ ...userSession, flags: { ...userSession.flags, guardrail: false } }));
    mountAt("/dashboard/reports?kind=guardrails");
    await gallerySearch();
    expect(galleryReports().Security).toEqual(["API Keys", "Credentials"]);
  });

  it("shows the account summary, without a resource, and an account's detail in its query string", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports?kind=accounts");
    expect(await screen.findByRole("button", { name: "Acme University" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Last activity" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Resource" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Acme University" }));
    expect(router.state.location.search).toBe("?kind=accounts&id=1");
    expect(await screen.findByRole("heading", { name: "Recent activity" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the accounts/ }));
    expect(router.state.location.search).toBe("?kind=accounts");
  });

  it("shows the users, banded by account, and a user's detail in its query string", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports");
    await openReport(user, "Users");
    expect(router.state.location.search).toBe("?kind=users");
    expect(screen.queryByRole("combobox", { name: "Resource" })).not.toBeInTheDocument();
    expect(await screen.findByRole("combobox", { name: "Account" })).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "ada" }));
    expect(router.state.location.search).toBe("?kind=users&id=7");
    expect(await screen.findByRole("heading", { name: "ada" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the users/ }));
    expect(router.state.location.search).toBe("?kind=users");
  });

  it("shows a class's progress and a student's in its query string, and keeps the range between them", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports");
    await openReport(user, "Class progress");
    expect(router.state.location.search).toBe("?kind=progress");
    expect(screen.queryByRole("combobox", { name: "Resource" })).not.toBeInTheDocument();
    await user.selectOptions(await screen.findByLabelText("Period"), "week");
    await user.click(await screen.findByRole("button", { name: "ada *" }));
    expect(router.state.location.search).toBe("?kind=progress&id=class-1-student-7");
    expect(await screen.findByRole("heading", { name: "Milestones" })).toBeInTheDocument();
    expect(screen.getByLabelText("Period")).toHaveValue("week");
    await user.click(screen.getByRole("button", { name: /Back to the class/ }));
    expect(router.state.location.search).toBe("?kind=progress&id=class-1");
    expect(screen.getByLabelText("Period")).toHaveValue("week");
  });

  it("shows what the models cost, and one model in its query string, and keeps the range between them", async () => {
    server.use(userSessionHandler, ...modelCostsHandlers(), ...modelCostDetailHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports");
    await openReport(user, "Model costs");
    expect(router.state.location.search).toBe("?kind=modelcosts");
    expect(screen.queryByRole("combobox", { name: "Resource" })).not.toBeInTheDocument();
    await user.selectOptions(await screen.findByLabelText("Period"), "month");
    const [button] = await screen.findAllByRole("button", { name: "meta-llama/llama-4" });
    await user.click(button);
    expect(new URLSearchParams(router.state.location.search).get("id")).toBe("2-meta-llama/llama-4");
    expect(await screen.findByRole("heading", { name: "Usage by source" })).toBeInTheDocument();
    expect(screen.getByLabelText("Period")).toHaveValue("month");
    await user.click(screen.getByRole("button", { name: /Back to every model/ }));
    expect(router.state.location.search).toBe("?kind=modelcosts");
  });

  it("shows the budgets, and one's past billing periods in its query string", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports?kind=budgets");
    await user.click(await screen.findByRole("button", { name: "monthly_ten_dollars" }));
    expect(router.state.location.search).toBe("?kind=budgets&id=1");
    expect(screen.getByRole("article", { name: "monthly_ten_dollars · ada" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the budgets/ }));
    expect(router.state.location.search).toBe("?kind=budgets");
  });

  it("shows the credentials, and opens an owner in the Users subject", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    const user = userEvent.setup();
    const router = mountAt("/dashboard/reports?kind=credentials");
    await user.click(await screen.findByRole("button", { name: "grace (inactive)" }));
    expect(router.state.location.search).toBe("?kind=users&id=8");
    expect(await screen.findByRole("button", { name: /Back to the users/ })).toBeInTheDocument();
  });

  it("shows the latency", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    mountAt("/dashboard/reports?kind=latency");
    expect(await screen.findByRole("article", { name: "Latency of prompts" })).toBeInTheDocument();
  });

  it("shows the errors, whose users open in the Users subject", async () => {
    server.use(userSessionHandler, ...accountReportHandlers());
    mountAt("/dashboard/reports?kind=errors");
    expect(await screen.findByRole("article", { name: "Errors" })).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "ada" })[0]);
    expect(await screen.findByRole("button", { name: /Back to the users/ })).toBeInTheDocument();
  });

  it("shows the LLMHosts", async () => {
    server.use(userSessionHandler, ...llmhostReportHandlers());
    mountAt("/dashboard/reports?kind=llmhosts");
    expect(await screen.findByRole("article", { name: "LLMHosts" })).toBeInTheDocument();
  });

  it("offers the LLMHosts and the vector databases only when they are enabled", async () => {
    const flags = { ...userSession.flags, llmhost: false, vectorsearch: false, vectorstore: false };
    server.use(sessionHandler({ ...userSession, flags }));
    mountAt("/dashboard/reports?kind=llmhosts");
    expect(await gallerySearch()).toBeInTheDocument();
    const offered = Object.values(galleryReports()).flat();
    for (const name of ["LLMHosts", "Vectorsearches", "Vectorstores"]) expect(offered).not.toContain(name);
  });

  it("shows the Vectorstores' summary", async () => {
    server.use(userSessionHandler, ...resourceReportHandlers("vectorstore"));
    mountAt("/dashboard/reports?kind=vectorstore");
    expect(await screen.findByRole("article", { name: "Vectorstores usage" })).toBeInTheDocument();
  });

  it("ignores a kind that it doesn't offer", async () => {
    server.use(userSessionHandler);
    mountAt("/dashboard/reports?kind=proxy&id=4");
    expect(await gallerySearch()).toBeInTheDocument();
  });

  it("says when a kind's resources can't be listed", async () => {
    server.use(
      userSessionHandler,
      http.get(LIST_API_URLS.provider, () => HttpResponse.json({}, { status: 503 })),
    );
    mountAt("/dashboard/reports?kind=provider");
    expect(await screen.findByText("Failed to list the resources: 503")).toBeInTheDocument();
  });

  it("says when the user has none of a kind's resources", async () => {
    server.use(
      userSessionHandler,
      http.get(LIST_API_URLS.provider, () => HttpResponse.json({})),
    );
    mountAt("/dashboard/reports?kind=provider");
    expect(await screen.findByText("You have none of these resources.")).toBeInTheDocument();
  });

  it("says when a kind's summary fails", async () => {
    server.use(userSessionHandler, ...resourceReportErrorHandlers("apikey"));
    mountAt("/dashboard/reports?kind=apikey");
    const menu = await resourceMenu();
    await vi.waitFor(() => expect(menu).toBeEnabled());
    // the menu's alert, and the summary's own.
    await vi.waitFor(() => expect(screen.getAllByRole("alert")).toHaveLength(2));
  });
});
