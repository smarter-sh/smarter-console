/** The Account page: opening, finding and changing accounts, and going on to add one. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter } from "react-router";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { server } from "@test/server";

import App from "@/App";
import type { AccountDetail, ConsoleSession, NewAccount } from "@/contract.gen";
import { ADMINISTERED_ACCOUNTS_API_URL } from "@/lib/administeredAccounts";
import { SHARED_IN_USE_API_URL } from "@/lib/editor";
import {
  accountBelowDetail,
  accountDetail,
  administeredAccounts,
  ownAccountDetail,
  staffSession,
  userSession,
} from "@/mocks/fixtures";
import { accountEditorHandlers, sessionHandler } from "@/mocks/handlers";
import { routes } from "@/router";

// the routes' code, which loads when it is first opened, can take longer than a query waits.
beforeAll(async () => {
  await Promise.all([import("@/routes/AccountPage"), import("@/routes/AddAccountsPage")]);
}, 30_000);

afterEach(() => {
  vi.restoreAllMocks();
});

const superuserSession = { ...staffSession, user: { ...staffSession.user!, isSuperuser: true } };

const SWITCH = "Can use resources shared by other accounts";

/** Opens the page, and returns its router and the accounts that it saves. */
function mount({
  session = staffSession,
  detail = accountDetail,
  path = "/account/",
}: { session?: ConsoleSession; detail?: AccountDetail; path?: string } = {}) {
  const requests: NewAccount[] = [];
  server.use(sessionHandler(session), ...accountEditorHandlers(detail, requests));
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  return { requests, router };
}

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

/** Chooses a suggestion of the search box. */
async function find(text: string, label: string) {
  const box = screen.getByLabelText<HTMLInputElement>("Find an account");
  await userEvent.type(box, text);
  await waitFor(() => expect(Array.from(box.list!.options, (option) => option.value)).toContain(label));
  fireEvent.change(box, { target: { value: label } });
}

describe("the Account page", () => {
  it("is not found for a user who is neither staff nor a superuser", async () => {
    mount({ session: userSession });
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });

  it("shows staff their own account without letting them change it", async () => {
    mount({ detail: ownAccountDetail });
    expect(await screen.findByText(/You can see your own account, but not change it/)).toBeInTheDocument();
    for (const name of ["Company name", "City", "Share resources with", SWITCH]) {
      expect(screen.getByLabelText(name)).toBeDisabled();
    }
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add its users" })).toBeInTheDocument();
  });

  it("lets staff above an account change only whether it uses shared resources", async () => {
    const { requests } = mount({ detail: accountBelowDetail });
    expect(await screen.findByText(/you don't belong to it/)).toBeInTheDocument();
    expect(screen.getByLabelText("Company name")).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Add its users" })).not.toBeInTheDocument();
    const toggle = screen.getByLabelText(SWITCH);
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    await press("Save");
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(requests).toEqual([{ ...accountDetail.account, useSharedResources: false }]);
    // what it lost is only shown before saving.
    expect(screen.queryByText(/After you save/)).not.toBeInTheDocument();
  });

  it("lists the shared resources in use before they are refused", async () => {
    mount();
    const toggle = await screen.findByLabelText(SWITCH);
    expect(screen.queryByText(/After you save/)).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(await screen.findByText("These stop working at once:")).toBeInTheDocument();
    const listed = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(listed).toEqual(
      expect.arrayContaining([
        "LLMClient it_help_desk, used by Orchestrator onboarding",
        "Guardrail pii_redaction, used by LLMClient tutor, 2 resources that you can't see",
        "A Plugin that you can't see, used by 1 resource that you can't see",
      ]),
    );
    await userEvent.click(toggle);
    expect(screen.queryByText(/After you save/)).not.toBeInTheDocument();
  });

  it("says when no shared resources are in use, or they can't be listed", async () => {
    mount();
    server.use(http.get(SHARED_IN_USE_API_URL, () => HttpResponse.json({ resources: [] })));
    const toggle = await screen.findByLabelText(SWITCH);
    await userEvent.click(toggle);
    expect(await screen.findByText("They don't use any now.")).toBeInTheDocument();
    expect(screen.queryByText("These stop working at once:")).not.toBeInTheDocument();
    await userEvent.click(toggle);
    const refusal = { detail: "This account doesn't exist.", fieldErrors: {} };
    server.use(http.get(SHARED_IN_USE_API_URL, () => HttpResponse.json(refusal, { status: 404 })));
    await userEvent.click(toggle);
    expect(await screen.findByRole("alert")).toHaveTextContent("This account doesn't exist.");
  });

  it("opens an account with what only a superuser may change locked", async () => {
    mount();
    expect(await screen.findByLabelText("Company name")).toHaveValue("Engines IT");
    expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { name: "Engines IT (1414-2135-6237)" })).toBeInTheDocument();
    expect(screen.getByLabelText("Find an account")).toBeEnabled();
    expect(screen.getByLabelText("Account number")).toBeDisabled();
    expect(screen.getByLabelText("Active")).toBeDisabled();
    expect(screen.getByLabelText("Active")).toHaveAccessibleDescription(/Only a superuser can change it/);
    const parent = screen.getByLabelText("Parent account");
    expect(parent).toBeDisabled();
    expect(parent).toHaveAccessibleDescription(/Only a superuser can change it/);
    await waitFor(() => expect(parent).toHaveValue("Analytical Engines (3141-5926-5359)"));
    expect(screen.getByLabelText("Share resources with")).toHaveDisplayValue("Every account under Analytical Engines");
    // what a new account starts with isn't said of one that exists.
    expect(screen.queryByText(/It starts as/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("names neither the parent nor the sharing that the user doesn't know", async () => {
    const account = { ...accountDetail.account, parent: "", shareScope: "unchanged" };
    const labels = { parentLabel: "An account that you don't administer", shareScopeLabel: "Accounts above this one" };
    mount({ detail: { ...accountDetail, ...labels, account } });
    expect(await screen.findByPlaceholderText("An account that you don't administer")).toBeDisabled();
    expect(screen.getByLabelText("Share resources with")).toHaveDisplayValue("Accounts above this one");
  });

  it("saves what the user changes, or discards it", async () => {
    const { requests } = mount();
    const city = await screen.findByLabelText("City");
    await userEvent.type(city, " North");
    expect(screen.getByText("Your changes aren't saved yet.")).toBeInTheDocument();
    await press("Discard changes");
    expect(city).toHaveValue("Seattle");
    await userEvent.clear(city);
    await userEvent.type(city, "Tacoma");
    await press("Save");
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(requests).toEqual([{ ...accountDetail.account, city: "Tacoma" }]);
    expect(city).toHaveValue("Tacoma");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("says why the api refuses a change, and keeps it", async () => {
    mount();
    const name = await screen.findByLabelText("Company name");
    await userEvent.clear(name);
    await userEvent.type(name, "Taken");
    await press("Save");
    expect(await screen.findByRole("alert")).toHaveTextContent("Another account has this company name.");
    expect(name).toHaveValue("Taken");
  });

  it("lets a superuser change the parent", async () => {
    const { requests } = mount({
      session: superuserSession,
      detail: { ...accountDetail, lockedFields: ["accountNumber"] },
    });
    const parent = await screen.findByLabelText("Parent account");
    await waitFor(() => expect(parent).toHaveValue("Analytical Engines (3141-5926-5359)"));
    await userEvent.clear(parent);
    expect(parent).toHaveAttribute("placeholder", "None: a top-level, billable account");
    await press("Save");
    await screen.findByText("Saved.");
    // a top-level account has nothing above it to share with.
    expect(requests[0]).toMatchObject({ parent: "", shareScope: "" });
  });

  it("finds another account, asking before it drops changes", async () => {
    const { router } = mount();
    await userEvent.type(await screen.findByLabelText("City"), " North");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await find("analytical", "Analytical Engines (3141-5926-5359)");
    expect(confirm).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("City")).toHaveValue("Seattle North");
    confirm.mockReturnValue(true);
    await find("analytical", "Analytical Engines (3141-5926-5359)");
    await waitFor(() => expect(screen.getByLabelText("Company name")).toHaveValue("Analytical Engines"));
    expect(router.state.location.search).toBe("?account=3141-5926-5359");
    expect(screen.getByLabelText("City")).toHaveValue("Seattle");
    expect(screen.getByLabelText("Find an account")).toHaveValue("");
  });

  it("has no account to find for a user of only one, with none under it", async () => {
    const searches: (string | null)[] = [];
    mount();
    server.use(
      http.get(ADMINISTERED_ACCOUNTS_API_URL, ({ request }) => {
        const { searchParams } = new URL(request.url);
        if (searchParams.get("q") === "") searches.push(searchParams.get("toOpen"));
        return HttpResponse.json({ accounts: administeredAccounts.slice(0, 1) });
      }),
    );
    await waitFor(() => expect(screen.getByLabelText("Find an account")).toBeDisabled());
    expect(searches[0]).toBe("true");
    expect(screen.getByRole("link", { name: "Add New Account" })).toBeInTheDocument();
  });

  it("goes on to add a new account, and back", async () => {
    const { router } = mount();
    await userEvent.click(await screen.findByRole("link", { name: "Add New Account" }));
    expect(await screen.findByRole("heading", { name: "New account" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/account/add");
    await userEvent.click(screen.getByRole("link", { name: "Your account" }));
    expect(await screen.findByRole("heading", { name: "Engines IT (1414-2135-6237)" })).toBeInTheDocument();
  });

  it("says when an account isn't the user's, and still finds others", async () => {
    mount({ path: "/account/?account=0000-0000-0000" });
    expect(await screen.findByRole("alert")).toHaveTextContent("This account doesn't exist");
    expect(screen.getByLabelText("Find an account")).toBeInTheDocument();
  });
});
