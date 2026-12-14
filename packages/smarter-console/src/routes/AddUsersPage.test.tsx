/** The Add New User page: who may open it, entering, opening and pasting users, checking them, and adding them. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter } from "react-router";
import { beforeAll, describe, expect, it } from "vitest";

import { server } from "@test/server";

import App from "@/App";
import type { ConsoleSession, NewUsersOptions, NewUsersRequest } from "@/contract.gen";
import { ADMINISTERED_ACCOUNTS_API_URL } from "@/lib/administeredAccounts";
import { NEW_USERS_API_URL } from "@/lib/newUsers";
import { newUsersOptions, staffSession, userSession } from "@/mocks/fixtures";
import { newUsersHandlers, sessionHandler, userEditorHandlers } from "@/mocks/handlers";
import { routes } from "@/router";

// the route's code, which loads when it is first opened, can take longer than a query waits.
beforeAll(async () => {
  await import("@/routes/AddUsersPage");
}, 30_000);

/** Opens the page, and returns the requests that it sends to check and add users. */
function mount(options: NewUsersOptions = newUsersOptions, session: ConsoleSession = staffSession) {
  const requests: NewUsersRequest[] = [];
  server.use(sessionHandler(session), ...newUsersHandlers(options, requests), ...userEditorHandlers());
  const router = createMemoryRouter(routes, { initialEntries: ["/account/users/add/"] });
  render(<App router={router} />);
  return requests;
}

/** Pastes a spreadsheet's cells into the table's first field. */
async function pasteCells(text: string) {
  await userEvent.click(await screen.findByLabelText(/^Email(, user 1)?$/));
  await userEvent.paste(text);
}

/** What the Account box suggests: a datalist's options, which the browser shows. */
function suggestions() {
  const { list } = screen.getByLabelText<HTMLInputElement>("Account");
  return Array.from(list?.options ?? [], (option) => option.value);
}

const CLASS = [
  "ada@example.com\talovelace\tAda\tLovelace",
  "existing@example.com\tghopper\tGrace\tHopper",
  "taken@example.com\taturing\tAlan\tTuring",
].join("\n");

describe("the Add New User page", () => {
  it("is not found for a user who is neither staff nor a superuser", async () => {
    mount(newUsersOptions, userSession);
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });

  it("is a form for one user, which explains its fields, on the account that the api starts with", async () => {
    mount();
    expect(await screen.findByLabelText("Account")).toHaveValue("Analytical Engines (3141-5926-5359)");
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("option", { name: "Superuser" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(/Leave it empty to create a random one/);
    // the platform's switch is off.
    expect(screen.getByLabelText("Email the password")).not.toBeChecked();
    expect(screen.getByLabelText("Role")).toHaveAccessibleDescription(/Staff also administer every account/);
    expect(screen.getByRole("heading", { name: "Permissions" })).toBeInTheDocument();
    // the browser's own.
    expect(screen.getByLabelText("Language of the emails")).toHaveValue("en");
    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
  });

  it("shows the account, without a choice, when it is the only one", async () => {
    mount({ ...newUsersOptions, canChooseAccount: false });
    const account = await screen.findByLabelText("Account");
    expect(account).toHaveValue("Analytical Engines (3141-5926-5359)");
    expect(account).toHaveAttribute("readonly");
    expect(account).toHaveAccessibleDescription(/the only one that you can add users to/);
  });

  it("adds one user, whose username it fills in", async () => {
    const requests = mount();
    await userEvent.type(await screen.findByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("First name"), "Ada");
    await userEvent.type(screen.getByLabelText("Last name"), "Lovelace");
    await userEvent.type(screen.getByLabelText("Password"), "a long password");
    await userEvent.click(screen.getByLabelText("Email the password"));
    await userEvent.selectOptions(screen.getByLabelText("Role"), "staff");
    await userEvent.selectOptions(screen.getByLabelText("Language of the emails"), "es");
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(await screen.findByText("Ready to add")).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toHaveValue("alovelace");
    await userEvent.click(screen.getByRole("button", { name: "Add 1 user" }));
    expect(await screen.findByText("Created")).toBeInTheDocument();
    expect(screen.getByText("1 user is in the account.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeDisabled();
    const ada = {
      username: "alovelace",
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
      password: "a long password",
      role: "staff",
      isAccountAdmin: false,
      isTest: false,
      sendPasswordEmail: true,
    };
    const choices = { accountNumber: "3141-5926-5359", language: "es", users: [ada] };
    expect(requests).toEqual([
      { ...choices, dryRun: true },
      { ...choices, dryRun: false },
    ]);
  });

  it("explains and sends who administers the account and who is a test user", async () => {
    const requests = mount();
    await pasteCells(CLASS);
    expect(screen.getByText(/Manages every resource in this account/)).toBeInTheDocument();
    expect(screen.getByText(/Never for real people/)).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Account admin, user 1"));
    await userEvent.click(screen.getByLabelText("Test user, user 2"));
    // staff administer the account anyway.
    await userEvent.selectOptions(screen.getByLabelText("Role, user 2"), "staff");
    expect(screen.getByLabelText("Account admin, user 2")).toBeChecked();
    expect(screen.getByLabelText("Account admin, user 2")).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    await screen.findByRole("button", { name: "Add 2 users" });
    expect(requests[0].users.map((user) => [user.isAccountAdmin, user.isTest])).toEqual([
      [true, false],
      [false, true],
      [false, false],
    ]);
  });

  it("adds the pasted rows that can be added, and the refused one once it is changed", async () => {
    const requests = mount();
    await pasteCells(CLASS);
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(await screen.findByText("Existing user, will join the account")).toBeInTheDocument();
    expect(screen.getByText("This username belongs to a user with another email address.")).toBeInTheDocument();
    expect(screen.getByText("1 user needs a change.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add 2 users" }));
    expect(await screen.findByText("Added to the account")).toBeInTheDocument();
    expect(requests.at(-1)?.users.map((user) => user.username)).toEqual(["alovelace", "ghopper"]);

    const email = screen.getByLabelText("Email, user 3");
    await userEvent.clear(email);
    await userEvent.type(email, "alan@example.com");
    expect(screen.queryByText("Can't be added")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    await userEvent.click(await screen.findByRole("button", { name: "Add 1 user" }));
    expect(await screen.findByText("3 users are in the account.")).toBeInTheDocument();
    // the users who were added aren't sent again.
    expect(requests.at(-1)?.users.map((user) => user.username)).toEqual(["aturing"]);
  });

  it("adds a class from a CSV file, a few users at a time", async () => {
    const requests = mount();
    const lines = Array.from({ length: 12 }, (_, index) => `student${index}@example.com,student${index},Student,Test`);
    const file = new File([["email,username,first_name,last_name", ...lines].join("\r\n")], "class.csv");
    await userEvent.upload(await screen.findByLabelText("CSV file"), file);
    expect(await screen.findByLabelText("Email, user 12")).toHaveValue("student11@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    await userEvent.click(await screen.findByRole("button", { name: "Add 12 users" }));
    expect(await screen.findByText("12 users are in the account.")).toBeInTheDocument();
    expect(requests.map((request) => request.users.length)).toEqual([12, 5, 5, 2]);
  });

  it("refuses a row that repeats another, without sending it", async () => {
    const requests = mount();
    await pasteCells("ada@example.com\tada\tAda\tLovelace\nADA@example.com\tada2\tAda\tLovelace");
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(await screen.findByRole("button", { name: "Add 1 user" })).toBeInTheDocument();
    expect(screen.getByText("Another user here has the same username or email address.")).toBeInTheDocument();
    expect(requests[0].users).toHaveLength(1);
  });

  it("says when pasted cells can't be read, and pastes a word as usual", async () => {
    mount();
    await pasteCells("Ada\tLovelace");
    expect(await screen.findByRole("alert")).toHaveTextContent("Its columns weren't recognized.");
    await pasteCells("ada@example.com");
    expect(screen.getByLabelText("Email")).toHaveValue("ada@example.com");
  });

  it("removes and clears users, and goes back to one form", async () => {
    mount();
    await pasteCells(CLASS);
    expect(screen.queryByRole("button", { name: "Add a row" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove user 1" }));
    expect(screen.getByLabelText("Email, user 1")).toHaveValue("existing@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.queryByRole("button", { name: /Remove user/ })).not.toBeInTheDocument();
  });

  it("must check again after the account changes", async () => {
    const requests = mount();
    await pasteCells(CLASS);
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    await screen.findByRole("button", { name: "Add 2 users" });
    const account = screen.getByLabelText("Account");
    await userEvent.clear(account);
    await userEvent.type(account, "engines i");
    expect(screen.queryByRole("button", { name: "Add 2 users" })).not.toBeInTheDocument();
    // what is typed is no account until a suggestion is chosen.
    expect(screen.getByText("Choose one of the suggestions.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
    await waitFor(() => expect(suggestions()).toEqual(["Engines IT (1414-2135-6237)"]));
    fireEvent.change(account, { target: { value: "Engines IT (1414-2135-6237)" } });
    expect(screen.queryByText("Choose one of the suggestions.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    await waitFor(() => expect(requests.at(-1)?.accountNumber).toBe("1414-2135-6237"));
  });

  it("lets a superuser add superusers, and says when the suggestions fail", async () => {
    const options = { ...newUsersOptions, canAddSuperusers: true, sendsPasswordEmail: true };
    const user = { ...userSession.user!, isSuperuser: true };
    mount(options, { ...staffSession, user, account: null });
    server.use(http.get(ADMINISTERED_ACCOUNTS_API_URL, () => HttpResponse.json({}, { status: 500 })));
    expect(await screen.findByRole("option", { name: "Superuser" })).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("An unknown error occurred.");
  });

  it("emails passwords as the platform does, unless the user chooses otherwise, and never to a test user", async () => {
    const requests = mount({ ...newUsersOptions, sendsPasswordEmail: true });
    expect(await screen.findByLabelText("Email the password")).toBeChecked();
    await pasteCells(CLASS);
    await userEvent.click(screen.getByLabelText("Email the password, user 1"));
    await userEvent.click(screen.getByLabelText("Test user, user 2"));
    expect(screen.getByLabelText("Email the password, user 2")).not.toBeChecked();
    expect(screen.getByLabelText("Email the password, user 2")).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    await screen.findByRole("button", { name: "Add 2 users" });
    expect(requests[0].users.map((user) => user.sendPasswordEmail)).toEqual([false, true, true]);
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByLabelText("Email the password")).toBeChecked();
  });

  it("says when a request fails, and keeps the rows", async () => {
    mount();
    await pasteCells(CLASS);
    server.use(http.post(NEW_USERS_API_URL, () => HttpResponse.json({}, { status: 500 })));
    await userEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("An unknown error occurred.");
    expect(screen.getByLabelText("Email, user 1")).toHaveValue("ada@example.com");
    expect(screen.getByRole("button", { name: "Check" })).toBeEnabled();
  });

  it("says when there is no account to add users to", async () => {
    mount({ ...newUsersOptions, account: null });
    expect(await screen.findByRole("alert")).toHaveTextContent("You don't belong to an account");
  });

  it("says why the api refuses the user", async () => {
    server.use(
      sessionHandler(staffSession),
      ...userEditorHandlers(),
      http.get(NEW_USERS_API_URL, () =>
        HttpResponse.json({ detail: "Only staff can add users.", fieldErrors: {} }, { status: 403 }),
      ),
    );
    render(<App router={createMemoryRouter(routes, { initialEntries: ["/account/users/add/"] })} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Only staff can add users.");
  });
});
