/** The diagram of what a user's permission settings result in. */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import { UserPermissionMap } from "@/components/UserPermissionMap";
import type { ExistingUser, UserPermissionMap as Contract } from "@/contract.gen";
import { USER_PERMISSION_MAP_API_URL } from "@/lib/userPermissionMap";
import { memberDetail } from "@/mocks/fixtures";
import { userPermissionMapHandler } from "@/mocks/handlers";

const saved = memberDetail.user;

/** Draws the diagram, and returns a function that changes the form. */
function mount(changes: Partial<ExistingUser> = {}, answer?: Contract) {
  const requests: URLSearchParams[] = [];
  server.use(
    http.get(USER_PERMISSION_MAP_API_URL, ({ request }) => {
      requests.push(new URL(request.url).searchParams);
      return answer && HttpResponse.json(answer);
    }),
    userPermissionMapHandler,
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = (values: Partial<ExistingUser>) => (
    <QueryClientProvider client={client}>
      <UserPermissionMap detail={memberDetail} values={{ ...saved, ...values }} />
    </QueryClientProvider>
  );
  const { rerender } = render(view(changes));
  return { requests, change: (values: Partial<ExistingUser>) => rerender(view(values)) };
}

/** The cards on one side, each as its name and what it says. */
async function cards(heading: string) {
  const list = await screen.findByRole("list", { name: heading });
  return within(list)
    .getAllByRole("listitem")
    .map((item) => Array.from(item.querySelectorAll("[title]"), (text) => text.textContent).join(": "));
}

const accounts = () => cards("Their accounts");
const can = () => cards("What they can do");

describe("the permissions diagram", () => {
  it("says what an ordinary user can do, and what it would take to do more", async () => {
    const { requests } = mount();
    expect(await accounts()).toEqual([
      "Analytical Engines: Member: manages their own resources",
      "Engines IT: Inactive account. Member: manages their own resources",
      "1 account that you can't see: They belong to it too",
    ]);
    expect(await can()).toEqual([
      "Use their own resources: In Analytical Engines, Engines IT, accounts that you can't see",
      "Use resources shared with them: From Smarter, Engines Security, 2 more accounts",
      "Manage everyone's resources: Needs Account admin, or the Staff role",
      "Add and change users: Needs the Staff role",
      "Change the accounts under theirs: Needs the Staff role",
      "Open the Django admin site: Needs the Staff role",
      "Read and change everything: Needs the Superuser role",
    ]);
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Role: User")).toBeInTheDocument();
    expect(screen.getByText("Can sign in")).toBeInTheDocument();
    // the account whose settings the form has stands out.
    const shown = screen.getByRole("listitem", { current: true });
    expect(shown).toHaveTextContent("Analytical Engines");
    expect(screen.queryByText("Preview: not saved yet")).not.toBeInTheDocument();
    expect(Object.fromEntries(requests[0])).toEqual({
      user: String(memberDetail.id),
      account: memberDetail.account?.accountNumber,
      role: "user",
      isActive: "true",
      isAccountAdmin: "false",
      isTest: "false",
    });
  });

  it("follows the form before it is saved", async () => {
    const { change, requests } = mount();
    await can();
    change({ isAccountAdmin: true, isTest: true });
    await waitFor(async () =>
      expect((await accounts())[0]).toBe("Analytical Engines: Test user. Manages every resource: Account admin"),
    );
    expect((await can())[2]).toBe("Manage everyone's resources: As Account admin, in Analytical Engines");
    expect(screen.getByText("Preview: not saved yet")).toBeInTheDocument();
    change({ role: "staff" });
    await waitFor(async () =>
      expect(await can()).toEqual([
        "Use their own resources: In Analytical Engines, Engines IT, accounts that you can't see",
        "Use resources shared with them: From Smarter, Engines Security, 2 more accounts",
        "Manage everyone's resources: As staff, in Analytical Engines, Engines IT, accounts that you can't see",
        "Add and change users: As staff, in Analytical Engines, Engines IT",
        "Change the accounts under theirs: As staff, in Engines HR",
        "Open the Django admin site: As staff",
        "Read and change everything: Needs the Superuser role",
      ]),
    );
    expect(screen.getByText("Role: Staff")).toBeInTheDocument();
    expect(requests.at(-1)?.get("role")).toBe("staff");
  });

  it("gives a superuser everything", async () => {
    mount({ role: "superuser" });
    await waitFor(async () =>
      expect((await can()).at(-1)).toBe("Read and change everything: As a superuser, in every account"),
    );
    expect((await can())[5]).toBe("Open the Django admin site: As a superuser");
    expect((await accounts())[0]).toBe("Analytical Engines: Manages everything: superuser");
  });

  it("blocks everything of a user who can't sign in", async () => {
    mount({ isActive: false });
    await waitFor(async () => expect((await can())[0]).toBe("Use their own resources: Blocked: they can't sign in"));
    expect((await can())[2]).toBe("Manage everyone's resources: Needs Account admin, or the Staff role");
    expect(screen.getByText("Can't sign in: not active")).toBeInTheDocument();
  });

  it("says when nothing is shared, nothing is under their accounts, and they have no account", async () => {
    const answer: Contract = {
      accounts: [],
      hiddenAccounts: 0,
      permissions: [
        {
          kind: "shared_resources",
          state: "denied",
          reason: "none",
          scope: { isEverywhere: false, accounts: [], more: 0, hasHidden: false },
        },
        {
          kind: "manage_accounts",
          state: "denied",
          reason: "none",
          scope: { isEverywhere: false, accounts: [], more: 0, hasHidden: false },
        },
      ],
    };
    mount({}, answer);
    expect(await accounts()).toEqual(["No account: They belong to none"]);
    expect(await can()).toEqual([
      "Use resources shared with them: No other account shares with theirs",
      "Change the accounts under theirs: No account is under theirs",
    ]);
  });

  it("says why the diagram can't be drawn", async () => {
    mount({ role: "owner" as ExistingUser["role"] });
    expect(await screen.findByText("Invalid request.")).toBeInTheDocument();
  });
});
