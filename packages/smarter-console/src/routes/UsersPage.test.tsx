/** The Users page: opening, finding and changing users, and going on to add one. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter } from "react-router";
import { beforeAll, describe, expect, it } from "vitest";

import { server } from "@test/server";

import App from "@/App";
import type { ConsoleSession, SaveUserRequest } from "@/contract.gen";
import { FIND_USERS_API_URL } from "@/lib/editor";
import { memberDetail, staffSession, userDetail, userSession } from "@/mocks/fixtures";
import { newUsersHandlers, sessionHandler, userEditorHandlers } from "@/mocks/handlers";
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
    await userEvent.selectOptions(await screen.findByLabelText("Account"), "1414-2135-6237");
    await waitFor(() => expect(router.state.location.search).toBe("?user=7&account=1414-2135-6237"));
    await waitFor(() => expect(screen.getByLabelText("Account")).toHaveValue("1414-2135-6237"));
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
    // their only account, so there is none to choose.
    expect(screen.getByLabelText("Account")).toHaveAttribute("readonly");

    await userEvent.type(screen.getByLabelText("New password"), "a long password");
    await userEvent.click(screen.getByLabelText("Active"));
    await userEvent.click(screen.getByLabelText("Account admin"));
    await userEvent.click(screen.getByLabelText("Test user"));
    await userEvent.selectOptions(screen.getByLabelText("Role"), "staff");
    expect(screen.getByLabelText("Account admin")).toBeDisabled();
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
