/** The Add New Account page: who may open it, checking and creating accounts, and going on to add their users. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter } from "react-router";
import { beforeAll, describe, expect, it } from "vitest";

import { server } from "@test/server";

import App from "@/App";
import type { ConsoleSession, NewAccountsRequest } from "@/contract.gen";
import { makeAccountRow, NEW_ACCOUNTS_API_URL } from "@/lib/newAccounts";
import { newAccountsOptions, newUsersOptions, staffSession, userSession } from "@/mocks/fixtures";
import {
  administeredAccountsHandler,
  newAccountsHandlers,
  newUsersHandlers,
  sessionHandler,
  userEditorHandlers,
} from "@/mocks/handlers";
import { routes } from "@/router";

// the routes' code, which loads when it is first opened, can take longer than a query waits.
beforeAll(async () => {
  await Promise.all([import("@/routes/AddAccountsPage"), import("@/routes/AddUsersPage")]);
}, 30_000);

/** Opens the page, and returns the requests that it sends to check and create accounts. */
function mount(session: ConsoleSession = staffSession) {
  const requests: NewAccountsRequest[] = [];
  server.use(sessionHandler(session), ...newAccountsHandlers(newAccountsOptions, requests));
  render(<App router={createMemoryRouter(routes, { initialEntries: ["/account/add/"] })} />);
  return requests;
}

/** Pastes a spreadsheet's cells into the form. */
async function pasteCells(text: string) {
  await userEvent.click(await screen.findByLabelText("Company name"));
  await userEvent.paste(text);
}

/** Types part of an account's name in the Parent account box, and chooses its suggestion. */
async function chooseParent(text: string, label: string) {
  const box = screen.getByLabelText<HTMLInputElement>("Parent account");
  await userEvent.clear(box);
  await userEvent.type(box, text);
  await waitFor(() => expect(Array.from(box.list!.options, (option) => option.value)).toContain(label));
  fireEvent.change(box, { target: { value: label } });
  expect(box).toHaveValue(label);
}

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("the Add New Account page", () => {
  it("is not found for a user who is neither staff nor a superuser", async () => {
    mount(userSession);
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });

  it("is a form for one account, which explains its fields", async () => {
    mount();
    expect(await screen.findByLabelText("Share resources with")).toHaveAccessibleDescription(
      /can use it, but not change/,
    );
    expect(screen.getByLabelText("Parent account")).toHaveAccessibleDescription(
      /^Required. The account above this one/,
    );
    expect(screen.queryByPlaceholderText(/billable/)).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Language" })).toHaveDisplayValue("English");
    const timezone = screen.getByLabelText<HTMLInputElement>("Time zone");
    expect(timezone).toHaveValue("UTC");
    expect(Array.from(timezone.list!.options, (option) => option.value)).toContain("America/Vancouver");
    expect(screen.getByText(/They don't change the language of the console/)).toBeInTheDocument();
    expect(screen.getByLabelText("Country")).toHaveDisplayValue("United States (US)");
    const currency = screen.getByLabelText<HTMLInputElement>("Currency");
    expect(currency).toHaveValue("USD");
    expect(Array.from(currency.list!.options, (option) => option.text)).toContain("Canadian Dollar (CAD)");
    expect(screen.getByRole("link", { name: "BCP 47" })).toHaveAttribute("href", expect.stringContaining("bcp47"));
    expect(screen.getByRole("link", { name: "IANA Time Zone Database" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ISO 4217" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a row" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove account/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
  });

  it("lets only a superuser leave the parent empty, and says who is billed", async () => {
    mount({ ...staffSession, user: { ...staffSession.user!, isSuperuser: true } });
    const parent = await screen.findByPlaceholderText("None: a top-level, billable account");
    expect(parent).toHaveAccessibleDescription(/Leave it empty for a top-level account, whose owner is billed/);
  });

  it("creates an account with every field, and goes on to add its users", async () => {
    const requests = mount();
    await userEvent.type(await screen.findByLabelText("Company name"), "Physics");
    expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText(/You become an administrator/)).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Active"));
    await chooseParent("engines i", "Engines IT (1414-2135-6237)");
    await userEvent.selectOptions(screen.getByLabelText("Share resources with"), "3141-5926-5359");
    await userEvent.selectOptions(screen.getByLabelText("Country"), "CA");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Language" }), "es");
    // typing replaces the time zone, which is selected when the box gets the focus.
    await userEvent.click(screen.getByLabelText("Company name"));
    screen.getByLabelText("Time zone").focus();
    await userEvent.keyboard("America/Vancouver");
    await userEvent.type(screen.getByLabelText("City"), "Vancouver");
    await press("Check");
    expect(await screen.findByText("Ready to create")).toBeInTheDocument();
    await press("Create 1 account");
    expect(await screen.findByText("1 account was created.")).toBeInTheDocument();
    expect(screen.getByLabelText("Account number")).toHaveValue("1111-0000-0000");
    expect(screen.getByLabelText("Company name")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
    const {
      id: _id,
      result: _result,
      ...physics
    } = makeAccountRow(newAccountsOptions.defaults, {
      companyName: "Physics",
      isActive: false,
      parent: "1414-2135-6237",
      shareScope: "3141-5926-5359",
      country: "CA",
      language: "es",
      timezone: "America/Vancouver",
      city: "Vancouver",
    });
    expect(requests).toEqual([
      { dryRun: true, accounts: [physics] },
      { dryRun: false, accounts: [physics] },
    ]);

    const created = { accountNumber: "1111-0000-0000", name: "Physics" };
    server.use(...newUsersHandlers({ ...newUsersOptions, account: created }), ...userEditorHandlers());
    await userEvent.click(screen.getByRole("link", { name: "Add its users" }));
    expect(await screen.findByLabelText("Account")).toHaveValue("Physics (1111-0000-0000)");
  });

  it("suggests the regions of the chosen country, and takes any other text", async () => {
    mount();
    const state = await screen.findByLabelText<HTMLInputElement>("State or region");
    const country = screen.getByLabelText("Country");
    const suggestions = () => Array.from(state.list!.options, (option) => option.text);
    await waitFor(() => expect(suggestions()).toEqual(["Washington (WA)"]));
    await userEvent.selectOptions(country, "CA");
    await waitFor(() => expect(suggestions()).toEqual(["Alberta (AB)", "British Columbia (BC)"]));
    fireEvent.change(state, { target: { value: "British Columbia" } });
    // a region of the old country is cleared, and other text is kept.
    await userEvent.selectOptions(country, "US");
    expect(state).toHaveValue("");
    await userEvent.type(state, "Cascadia");
    await userEvent.selectOptions(country, "GB");
    expect(state).toHaveValue("Cascadia");
    await waitFor(() => expect(suggestions()).toEqual([]));
  });

  it("stops sharing with an account that isn't above the new parent", async () => {
    mount();
    const share = await screen.findByLabelText("Share resources with");
    await chooseParent("engines i", "Engines IT (1414-2135-6237)");
    await userEvent.selectOptions(share, "3141-5926-5359");
    fireEvent.change(screen.getByLabelText("Parent account"), {
      target: { value: "Analytical Engines (3141-5926-5359)" },
    });
    expect(share).toHaveValue("3141-5926-5359");
    await userEvent.clear(screen.getByLabelText("Parent account"));
    expect(share).toHaveValue("");
  });

  it("creates the pasted accounts that can be, and the refused one once it is changed", async () => {
    const requests = mount();
    await pasteCells("Physics, Fall\nTaken\nphysics, fall\nChemistry\t2222-0000-0000");
    await press("Check");
    expect(await screen.findByText("Another account has this company name.")).toBeInTheDocument();
    expect(screen.getByText("Another account here has the same company name or account number.")).toBeInTheDocument();
    expect(screen.getByText("2 accounts need a change.")).toBeInTheDocument();
    expect(requests[0].accounts).toHaveLength(3);
    await press("Create 2 accounts");
    expect(await screen.findByText(/2 accounts were created./)).toBeInTheDocument();
    expect(screen.getByLabelText("Account number, account 4")).toHaveValue("2222-0000-0000");

    await press("Remove account 3");
    const name = screen.getByLabelText("Company name, account 2");
    await userEvent.clear(name);
    await userEvent.type(name, "Biology");
    await press("Check");
    await userEvent.click(await screen.findByRole("button", { name: "Create 1 account" }));
    expect(await screen.findByText("3 accounts were created.")).toBeInTheDocument();
    // the accounts that were created aren't sent again.
    expect(requests.at(-1)?.accounts.map((account) => account.companyName)).toEqual(["Biology"]);
  });

  it("replaces the form with a CSV file's accounts, and says when it can't read one", async () => {
    mount({ ...staffSession, user: { ...staffSession.user!, isSuperuser: true } });
    await userEvent.type(await screen.findByLabelText("Company name"), "Typed");
    const input = screen.getByLabelText("CSV file");
    expect(screen.queryByText(/You become an administrator/)).not.toBeInTheDocument();
    await userEvent.upload(input, new File(["Physics,Fall,2026"], "bad.csv"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Its columns weren't recognized.");
    expect(screen.getByLabelText("Company name")).toHaveValue("Typed");
    const good = 'company_name,country,parent\n"Physics, Fall",Canada,1414-2135-6237\nChemistry,CA,9999-0000-0000';
    await userEvent.upload(input, new File([good], "good.csv"));
    expect(await screen.findByLabelText("Company name, account 1")).toHaveValue("Physics, Fall");
    // a value that isn't a choice is kept, for the api to refuse.
    expect(screen.getByLabelText("Country, account 1")).toHaveValue("Canada");
    expect(screen.getByLabelText("Country, account 2")).toHaveDisplayValue("Canada (CA)");
    // a parent's number is shown with its name, if the user administers it.
    await waitFor(() =>
      expect(screen.getByLabelText("Parent account, account 1")).toHaveValue("Engines IT (1414-2135-6237)"),
    );
    expect(screen.getByLabelText("Parent account, account 2")).toHaveValue("9999-0000-0000");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await press("Clear");
    expect(screen.getByLabelText("Company name")).toHaveValue("");
  });

  it("says when a request fails, and keeps the form", async () => {
    mount();
    await userEvent.type(await screen.findByLabelText("Company name"), "Physics");
    server.use(http.post(NEW_ACCOUNTS_API_URL, () => HttpResponse.json({}, { status: 500 })));
    await press("Check");
    expect(await screen.findByRole("alert")).toHaveTextContent("An unknown error occurred.");
    expect(screen.getByLabelText("Company name")).toHaveValue("Physics");
  });

  it("says why the api refuses the user", async () => {
    server.use(
      sessionHandler(staffSession),
      administeredAccountsHandler,
      http.get(NEW_ACCOUNTS_API_URL, () =>
        HttpResponse.json({ detail: "Only staff can add accounts.", fieldErrors: {} }, { status: 403 }),
      ),
    );
    render(<App router={createMemoryRouter(routes, { initialEntries: ["/account/add/"] })} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Only staff can add accounts.");
  });
});
