/** The diagram of what an account's sharing settings result in. */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import { SharingMap } from "@/components/SharingMap";
import type { NewAccount, SharingMap as Contract } from "@/contract.gen";
import { SHARING_MAP_API_URL } from "@/lib/sharingMap";
import { accountDetail, sharingGroup, sharingMap } from "@/mocks/fixtures";
import { sharingMapHandler } from "@/mocks/handlers";

const COMPANY = "3141-5926-5359";
const saved = accountDetail.account;

/** Draws the diagram, and returns a function that changes the form. */
function mount(changes: Partial<NewAccount> = {}, answer?: Contract) {
  const requests: URLSearchParams[] = [];
  server.use(
    http.get(SHARING_MAP_API_URL, ({ request }) => {
      requests.push(new URL(request.url).searchParams);
      return answer && HttpResponse.json(answer);
    }),
    sharingMapHandler,
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = (values: Partial<NewAccount>) => (
    <QueryClientProvider client={client}>
      <SharingMap account={{ ...saved, ...values }} saved={saved} />
    </QueryClientProvider>
  );
  const { rerender } = render(view(changes));
  return { requests, change: (values: Partial<NewAccount>) => rerender(view(values)) };
}

/** The cards on one side, each as its name and what it says. */
async function cards(heading: string) {
  const list = await screen.findByRole("list", { name: heading });
  return within(list)
    .getAllByRole("listitem")
    .map((item) => Array.from(item.querySelectorAll("[title]"), (text) => text.textContent).join(": "));
}

const uses = () => cards("Whose resources it can use");
const usedBy = () => cards("Who can use its resources");

describe("the sharing diagram", () => {
  it("says who shares with the account, and who can use its resources", async () => {
    const { requests } = mount();
    expect(await uses()).toEqual([
      "Smarter: The Smarter account: shares with everyone",
      "Engines Security: Shares with this account",
      "Analytical Engines: Doesn't share with this account",
      "Engines Accounting: Doesn't share with this account",
    ]);
    expect(await usedBy()).toEqual([
      "Analytical Engines: Can use its resources",
      "Engines Accounting: Can use its resources",
      "Engines Security: Can use its resources",
      "4 more accounts: Can use its resources",
      "Accounts that you can't see: Can use its resources",
      "Engines HR: Blocked: its own switch is off",
      "Engines Recruiting: Blocked: the switch of Engines HR is off",
    ]);
    expect(screen.getByText("Shares its resources")).toBeInTheDocument();
    expect(screen.getByText("Accepts shared resources")).toBeInTheDocument();
    expect(screen.queryByText("Preview: not saved yet")).not.toBeInTheDocument();
    expect(Object.fromEntries(requests[0])).toEqual({
      account: saved.accountNumber,
      parent: COMPANY,
      shareScope: COMPANY,
      useSharedResources: "true",
    });
  });

  it("follows the form before it is saved", async () => {
    const { change } = mount();
    await uses();
    change({ useSharedResources: false, shareScope: "" });
    expect(screen.getByText("Preview: not saved yet")).toBeInTheDocument();
    expect(screen.getByText("Keeps its resources private")).toBeInTheDocument();
    expect(screen.getByText("Refuses shared resources, except the Smarter account's")).toBeInTheDocument();
    await waitFor(async () =>
      expect(await uses()).toContain("Engines Security: Blocked: this account's switch is off"),
    );
    const readers = await usedBy();
    expect(readers[0]).toBe("Nobody else: It shares nothing");
    expect(readers).toContain("Analytical Engines: Is above it, but can't use them");
    expect(readers).toContain("Engines Accounting: Can't use its resources");
    change({ shareScope: "self" });
    await waitFor(async () =>
      expect((await usedBy())[0]).toBe("No other account yet: There is none in the group that it shares with"),
    );
  });

  it("stays as it was while the name of a parent is typed", async () => {
    const { change, requests } = mount();
    await uses();
    change({ parent: "Analyt" });
    expect(await uses()).toHaveLength(4);
    expect(requests).toHaveLength(1);
  });

  it("names the switch above an account that blocks it, if the user may know of it", async () => {
    const map = sharingMap("", true);
    const blocked = { ...map.uses.shared.accounts[1], refusedBy: "Analytical Engines" };
    const refused = sharingGroup([blocked, { ...blocked, accountNumber: "1", refusedBy: "" }]);
    const reader = sharingGroup([{ ...blocked, refusedBy: "" }]);
    const none = sharingGroup();
    mount({}, { uses: { ...map.uses, refused }, usedBy: { shared: none, refused: reader, unshared: none } });
    expect(await uses()).toEqual(
      expect.arrayContaining([
        "Engines Security: Blocked: the switch of Analytical Engines is off",
        "Engines Security: Blocked: a switch above this account is off",
      ]),
    );
    expect(await usedBy()).toEqual(["Engines Security: Blocked: a switch above it is off"]);
  });

  it("says when nobody shares with the account, as with the Smarter account", async () => {
    const none = { shared: sharingGroup(), refused: sharingGroup(), unshared: sharingGroup() };
    mount({}, { uses: none, usedBy: { ...none, shared: sharingGroup([], 1) } });
    expect(await uses()).toEqual(["Only its own resources: No other account shares with it"]);
    expect(await usedBy()).toEqual(["1 more account: Can use its resources"]);
  });

  it("says what the api asks for", async () => {
    server.use(sharingMapHandler);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <SharingMap account={{ ...saved, companyName: "", parent: "" }} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Choose a parent account.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
