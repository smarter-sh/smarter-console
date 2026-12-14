/** The Users page: opening, finding and changing users, and going on to add one. */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter } from "react-router";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { server } from "@test/server";

import App from "@/App";
import type { ChangeUserAccountRequest, ConsoleSession, SaveUserRequest, UserDetail } from "@/contract.gen";
import { FIND_USERS_API_URL, USER_ACCOUNTS_API_URL, USER_EDITOR_API_URL } from "@/lib/editor";
import { memberDetail, staffSession, superuserDetail, userDetail, userSession } from "@/mocks/fixtures";
import { newUsersHandlers, sessionHandler, userAccountsHandlers, userEditorHandlers } from "@/mocks/handlers";
import { routes } from "@/router";

// the routes' code, which loads when it is first opened, can take longer than a query waits.
beforeAll(async () => {
  await Promise.all([import("@/routes/UsersPage"), import("@/routes/AddUsersPage")]);
}, 30_000);

/** Opens the page, and returns its router and the users that it saves. */
function mount(path = "/account/users/", session: ConsoleSession = staffSession) {
  const requests: SaveUserRequest[] = [];
  server.use(sessionHandler(session), ...newUsersHandlers(), ...userEditorHandlers(requests));
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  return { requests, router };
}

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("the Users page", () => {
  it("is not found for a user who is neither staff nor a superuser", async () => {
    mount("/account/users/", userSession);
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });

  it("opens the signed-in user, who can't change their own role", async () => {
    mount();
    expect(await screen.findByLabelText("Email")).toHaveValue("ann@example.com");
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { name: /^Ann Babbage \(ann@example.com\)/ })).toHaveTextContent("You");
    for (const name of ["Username", "Role", "Active", "Account admin", "Test user"]) {
      expect(screen.getByLabelText(name)).toBeDisabled();
    }
    expect(screen.getByLabelText("New password")).toHaveValue("");
    expect(screen.getByLabelText("Language of the emails")).toHaveAccessibleDescription(
      "The language of the emails that a user receives, beginning with their welcome email.",
    );
    expect(screen.queryByRole("option", { name: "Superuser" })).not.toBeInTheDocument();
  });

  it("shows the user's settings in another of their accounts", async () => {
    const { requests, router } = mount();
    const accounts = await screen.findByRole("list", { name: "The user's accounts" });
    expect(within(accounts).getAllByRole("listitem")).toHaveLength(2);
    expect(within(accounts).getByText("Active")).toBeInTheDocument();
    expect(within(accounts).getByText("Inactive")).toBeInTheDocument();
    // staff can't take themselves out of an account.
    expect(within(accounts).queryByRole("button", { name: /^Remove from/ })).not.toBeInTheDocument();
    await press("Show the settings in Engines IT (1414-2135-6237)");
    await waitFor(() => expect(router.state.location.search).toBe("?user=7&account=1414-2135-6237"));
    expect(await screen.findByRole("heading", { name: "Settings in Engines IT" })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Language of the emails"), "es");
    await press("Save");
    await screen.findByText("Saved.");
    const user = { ...userDetail.user, language: "es" };
    expect(requests).toEqual([{ id: 7, accountNumber: "1414-2135-6237", user }]);
  });

  it("finds a user, and changes them", async () => {
    const { requests, router } = mount();
    const box = await screen.findByLabelText<HTMLInputElement>("Find a user");
    await userEvent.type(box, "ada love");
    const label = "Ada Lovelace (ada@example.com)";
    await waitFor(() => expect(Array.from(box.list!.options, (option) => option.value)).toEqual([label]));
    fireEvent.change(box, { target: { value: label } });
    expect(await screen.findByRole("heading", { name: label })).toBeInTheDocument();
    expect(router.state.location.search).toBe("?user=8");
    // their only account, so there is no other to show, and they stay in it.
    expect(screen.queryByRole("button", { name: /^(Show the settings|Remove from)/ })).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("New password"), "a long password");
    await userEvent.click(screen.getByLabelText("Active"));
    await userEvent.click(screen.getByLabelText("Account admin"));
    await userEvent.click(screen.getByLabelText("Test user"));
    await userEvent.selectOptions(screen.getByLabelText("Role"), "staff");
    expect(screen.getByLabelText("Account admin")).toBeChecked();
    await press("Save");
    await screen.findByText("Saved.");
    const user: SaveUserRequest["user"] = {
      ...memberDetail.user,
      password: "a long password",
      isActive: false,
      isAccountAdmin: true,
      isTest: true,
      role: "staff",
    };
    expect(requests).toEqual([{ id: 8, accountNumber: "3141-5926-5359", user }]);
    expect(screen.getByLabelText("New password")).toHaveValue("");
  });

  it("says why the api refuses a change, and keeps it", async () => {
    mount("/account/users/?user=8");
    const email = await screen.findByLabelText("Email");
    await userEvent.clear(email);
    await userEvent.type(email, "taken@example.com");
    await press("Save");
    expect(await screen.findByRole("alert")).toHaveTextContent("This email address belongs to another user.");
    expect(email).toHaveValue("taken@example.com");
  });

  it("only shows a user whom the signed-in user may not change", async () => {
    mount("/account/users/?user=9");
    expect(await screen.findByRole("note")).toHaveTextContent("You can see this user, but not change them.");
    expect(screen.getByRole("heading", { name: "grace (grace)" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeDisabled();
    expect(screen.getByLabelText("New password")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("says when a user isn't found, or can't be searched for", async () => {
    mount("/account/users/?user=99");
    expect(await screen.findByRole("alert")).toHaveTextContent("This user doesn't exist");
    server.use(http.post(FIND_USERS_API_URL, () => HttpResponse.json({}, { status: 500 })));
    await userEvent.type(screen.getByLabelText("Find a user"), "x");
    await waitFor(() => expect(screen.getAllByRole("alert")).toHaveLength(2));
  });

  it("goes on to add a new user, and back", async () => {
    const { router } = mount();
    await userEvent.click(await screen.findByRole("link", { name: "Add New User" }));
    expect(await screen.findByRole("heading", { name: "New user" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/account/users/add");
    await userEvent.click(screen.getByRole("link", { name: "Your user" }));
    expect(await screen.findByLabelText("Email")).toHaveValue("ann@example.com");
  });
});

describe("the accounts of a user", () => {
  const ENGINES = "Analytical Engines (3141-5926-5359)";
  const IT = "Engines IT (1414-2135-6237)";

  /** Opens a superuser's own user, and returns the router and the changes to their accounts. */
  async function mountSuperuser() {
    const { router } = mount();
    const changes: ChangeUserAccountRequest[] = [];
    server.use(...userAccountsHandlers(changes));
    await screen.findByRole("list", { name: "The user's accounts" });
    return { router, changes };
  }

  /** The names of the accounts in the list, of the two that the fixtures have. */
  const accountNames = () => {
    const list = within(screen.getByRole("list", { name: "The user's accounts" }));
    return list.getAllByText(/^(Analytical Engines|Engines IT)$/).map((name) => name.textContent);
  };

  it("locks only a superuser's own username", async () => {
    await mountSuperuser();
    expect(screen.getByLabelText("Username")).toBeDisabled();
    for (const name of ["Email", "Role", "Active", "Account admin", "Test user"]) {
      expect(screen.getByLabelText(name)).toBeEnabled();
    }
  });

  it("asks before a superuser gives up their own access", async () => {
    await mountSuperuser();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await userEvent.selectOptions(screen.getByLabelText("Role"), "user");
    await press("Save");
    expect(confirm).toHaveBeenCalledOnce();
    expect(screen.getByText("Your changes aren't saved yet.")).toBeInTheDocument();
    confirm.mockRestore();
  });

  it("removes the user once what they own is confirmed", async () => {
    const { changes, router } = await mountSuperuser();
    await press(`Remove from ${IT}`);
    let dialog = await screen.findByRole("dialog", { name: "Remove the user from Engines IT?" });
    expect(await within(dialog).findByText("Secrets: 2")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(changes).toEqual([]);

    await press(`Remove from ${IT}`);
    dialog = await screen.findByRole("dialog");
    await userEvent.click(await within(dialog).findByRole("button", { name: "OK" }));
    await waitFor(() => expect(accountNames()).toEqual(["Analytical Engines"]));
    const shownAccountNumber = "3141-5926-5359";
    const accountNumber = "1414-2135-6237";
    expect(changes).toEqual([{ id: 10, accountNumber, action: "remove", deleteOwned: true, shownAccountNumber }]);
    expect(router.state.location.search).toBe("?user=10&account=3141-5926-5359");
  });

  it("says why the user can't be removed, and offers no way to", async () => {
    await mountSuperuser();
    await press(`Remove from ${ENGINES}`);
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText(/LLMHost llama/)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "OK" })).not.toBeInTheDocument();
  });

  it("removes a user who owns nothing, and says when what they own can't be read", async () => {
    const { changes } = await mountSuperuser();
    server.use(http.get(USER_ACCOUNTS_API_URL, () => HttpResponse.json({}, { status: 404 })));
    await press(`Remove from ${IT}`);
    expect(await within(await screen.findByRole("dialog")).findByRole("alert")).toBeInTheDocument();
    await press("Cancel");
    server.use(http.get(USER_ACCOUNTS_API_URL, () => HttpResponse.json({ refusal: "", owned: [] })));
    await press(`Remove from ${IT}`);
    expect(await screen.findByText(/They own nothing in this account/)).toBeInTheDocument();
    await press("OK");
    await waitFor(() => expect(changes).toHaveLength(1));
    expect(changes[0].deleteOwned).toBe(false);
  });

  it("adds the user to an account, unless they are in it", async () => {
    const { changes } = await mountSuperuser();
    const box = screen.getByLabelText<HTMLInputElement>("Add to an account");
    expect(screen.getByRole("button", { name: "Add to account" })).toBeDisabled();
    const add = async (label: string) => {
      fireEvent.change(box, { target: { value: label.split(" (")[0] } });
      await waitFor(() => expect(Array.from(box.list!.options, (option) => option.value)).toContain(label));
      fireEvent.change(box, { target: { value: label } });
      await press("Add to account");
    };
    await add(ENGINES);
    expect(await screen.findByRole("alert")).toHaveTextContent("already in this account");
    await press(`Remove from ${IT}`);
    await userEvent.click(await screen.findByRole("button", { name: "OK" }));
    await waitFor(() => expect(accountNames()).toEqual(["Analytical Engines"]));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await add(IT);
    await waitFor(() => expect(accountNames()).toEqual(["Analytical Engines", "Engines IT"]));
    expect(changes.map(({ action }) => action)).toEqual(["add", "remove", "add"]);
    // the page still shows the same account's settings.
    expect(screen.getByRole("heading", { name: "Settings in Analytical Engines" })).toBeInTheDocument();
  });

  it("waits until the form's changes are saved", async () => {
    await mountSuperuser();
    await userEvent.type(screen.getByLabelText("First name"), "x");
    expect(screen.getByRole("button", { name: `Remove from ${IT}` })).toBeDisabled();
    expect(screen.getByLabelText("Add to an account")).toBeDisabled();
    expect(screen.getByText(/Save or discard your changes before/)).toBeInTheDocument();
  });

  it("shows no settings for a user who is in no account", async () => {
    mount();
    const nowhere: UserDetail = { ...superuserDetail, account: null, accounts: [], canRemoveAccounts: false };
    server.use(http.get(USER_EDITOR_API_URL, () => HttpResponse.json(nowhere)));
    expect(await screen.findByText("The user is in no account.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Language of the emails")).not.toBeInTheDocument();
  });
});
