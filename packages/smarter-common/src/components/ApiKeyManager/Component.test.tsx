import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import { sessionContext } from "../../mocks/example";
import {
  API_KEY_SCOPE,
  apiKeyErrorHandlers,
  apiKeyHandlers,
  apiKeyList,
  apiKeys,
  createdApiKey,
} from "../../mocks/apiKeys";
import { API_KEYS_URL } from "./api";
import ApiKeyManager, { type ApiKeyManagerProps } from "./Component";

/** Records the requests that the key manager sends, after answering them with the example handlers. */
function recordRequests() {
  const requests: { method: string; url: string; body: unknown }[] = [];
  server.events.on("request:start", async ({ request }) => {
    const body =
      request.method === "GET"
        ? null
        : await request
            .clone()
            .json()
            .catch(() => null);
    requests.push({ method: request.method, url: new URL(request.url).pathname + new URL(request.url).search, body });
  });
  return requests;
}

function renderManager(props: Partial<ApiKeyManagerProps> = {}) {
  return render(<ApiKeyManager sessionContext={sessionContext} filter={{ scope: API_KEY_SCOPE }} {...props} />);
}

/** A key's card, by the key's name. */
async function card(name: string) {
  const heading = await screen.findByRole("heading", { name });
  return heading.closest("article") as HTMLElement;
}

describe("ApiKeyManager", () => {
  it("shows the keys, their usage and their budgets", async () => {
    server.use(...apiKeyHandlers());
    renderManager();
    const production = await card("production_backend");
    expect(within(production).getByText("Active")).toBeInTheDocument();
    expect(within(production).getByText("daily_five_dollars")).toBeInTheDocument();
    const meter = within(production).getByRole("meter", { name: "daily_five_dollars" });
    expect(meter).toHaveValue(25);
    expect(within(production).getByRole("img", { name: /Tokens per day/ })).toBeInTheDocument();
    const batch = await card("nightly_batch");
    expect(within(batch).getByText("Blocking")).toBeInTheDocument();
    const revoked = await card("old_prototype");
    expect(within(revoked).getByText("Revoked")).toBeInTheDocument();
    expect(within(revoked).getByRole("button", { name: "Activate" })).toBeInTheDocument();
    const shared = await card("staff_notebook");
    expect(within(shared).queryByRole("button", { name: "Revoke" })).not.toBeInTheDocument();
    expect(within(shared).queryByRole("combobox", { name: "Attach a budget" })).not.toBeInTheDocument();
    expect(within(production).getByText("203.0.113.0/24")).toBeInTheDocument();
    expect(within(revoked).getByText("Anywhere")).toBeInTheDocument();
    // three of the four keys are active.
    expect(screen.getByRole("group", { name: "Active keys" })).toHaveTextContent("3");
  });

  it("asks for one key's usage", async () => {
    const requests = recordRequests();
    server.use(...apiKeyHandlers({ ...apiKeyList, objects: [apiKeys[0]] }));
    renderManager({ filter: { keyId: apiKeys[0].keyId }, allowCreate: false });
    await card("production_backend");
    expect(requests[0].url).toBe(`${API_KEYS_URL}?key=${apiKeys[0].keyId}`);
    expect(screen.queryByRole("button", { name: "Create key" })).not.toBeInTheDocument();
  });

  it("issues a key scoped to its resource, and shows its token once, with the quick start", async () => {
    const user = userEvent.setup();
    const requests = recordRequests();
    server.use(...apiKeyHandlers());
    renderManager({ quickStart: (token) => `client = OpenAI(api_key="${token}")` });
    await user.click(await screen.findByRole("button", { name: "Create key" }));
    const dialog = screen.getByRole("dialog", { name: "Create an API key" });
    await user.type(within(dialog).getByLabelText("Name"), "new_key");
    await user.type(within(dialog).getByLabelText("Description"), "For the demo.");
    await user.selectOptions(within(dialog).getByLabelText("Expires"), "After 30 days");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    const reveal = await screen.findByRole("dialog", { name: "Your new key: new_key" });
    expect(within(reveal).getByText(createdApiKey.token)).toBeInTheDocument();
    expect(within(reveal).getByText(`client = OpenAI(api_key="${createdApiKey.token}")`)).toBeInTheDocument();
    expect(within(reveal).getByRole("button", { name: "Copy the key" })).toBeInTheDocument();
    const created = requests.find((request) => request.method === "POST");
    expect(created?.body).toEqual({
      name: "new_key",
      description: "For the demo.",
      tags: [],
      annotations: {},
      allowedNetworks: [],
      expiresInDays: 30,
      expiresOn: null,
      resourceScope: API_KEY_SCOPE,
    });
    // the dialog's footer button; the header's close icon has the same name.
    const closeButtons = within(reveal).getAllByRole("button", { name: "Close" });
    await user.click(closeButtons[closeButtons.length - 1]);
    expect(screen.queryByText(createdApiKey.token)).not.toBeInTheDocument();
  });

  it("issues a key with tags, annotations and a last day", async () => {
    const user = userEvent.setup();
    const requests = recordRequests();
    server.use(...apiKeyHandlers());
    renderManager();
    await user.click(await screen.findByRole("button", { name: "Create key" }));
    const dialog = screen.getByRole("dialog", { name: "Create an API key" });
    await user.type(within(dialog).getByLabelText("Name"), "tagged_key");
    await user.type(within(dialog).getByLabelText("Tags"), "team-data, notebook, team-data");
    await user.type(within(dialog).getByLabelText("Annotations"), "acme.com/cost-center=4410");
    await user.type(within(dialog).getByLabelText("Allowed networks"), "203.0.113.0/24,{enter}2001:db8::/32");
    await user.selectOptions(within(dialog).getByLabelText("Expires"), "On a date…");
    const lastDay = within(dialog).getByLabelText("Last day on which the key works (UTC)");
    await user.type(lastDay, "2030-01-31");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await screen.findByRole("dialog", { name: /Your new key/ });
    const created = requests.find((request) => request.method === "POST");
    expect(created?.body).toEqual({
      name: "tagged_key",
      description: "",
      tags: ["team-data", "notebook"],
      annotations: { "acme.com/cost-center": "4410" },
      allowedNetworks: ["203.0.113.0/24", "2001:db8::/32"],
      expiresInDays: null,
      expiresOn: "2030-01-31",
      resourceScope: API_KEY_SCOPE,
    });
  });

  it("changes the networks that a key may be used from, and shows the api's refusal", async () => {
    const user = userEvent.setup();
    const requests = recordRequests();
    server.use(...apiKeyHandlers());
    renderManager();
    const production = await card("production_backend");
    await user.click(
      within(production).getByRole("button", { name: "Change the allowed networks of production_backend" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Allowed networks of production_backend" });
    const field = within(dialog).getByLabelText("Allowed networks");
    expect(field).toHaveValue("203.0.113.0/24\n2001:db8::/32");
    await user.clear(field);
    await user.type(field, "10.8.0.0/16");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Allowed networks of/ })).not.toBeInTheDocument());
    const patched = requests.find((request) => request.method === "PATCH");
    expect(patched?.url).toBe(`${API_KEYS_URL}${apiKeys[0].keyId}/`);
    expect(patched?.body).toEqual({ allowedNetworks: ["10.8.0.0/16"] });

    server.use(
      http.patch(`${API_KEYS_URL}:keyId/`, () =>
        HttpResponse.json({ error: "Not a network: the office." }, { status: 400 }),
      ),
    );
    await user.click(
      within(production).getByRole("button", { name: "Change the allowed networks of production_backend" }),
    );
    const again = screen.getByRole("dialog", { name: "Allowed networks of production_backend" });
    await user.type(within(again).getByLabelText("Allowed networks"), " the office");
    await user.click(within(again).getByRole("button", { name: "OK" }));
    expect(await within(again).findByText(/Not a network/)).toBeInTheDocument();
  });

  it("asks again for an annotation that isn't key=value, or a missing last day, without sending the form", async () => {
    const user = userEvent.setup();
    const requests = recordRequests();
    server.use(...apiKeyHandlers());
    renderManager();
    await user.click(await screen.findByRole("button", { name: "Create key" }));
    const dialog = screen.getByRole("dialog", { name: "Create an API key" });
    await user.type(within(dialog).getByLabelText("Name"), "bad_key");
    await user.type(within(dialog).getByLabelText("Annotations"), "no equals sign");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("no equals sign");
    await user.clear(within(dialog).getByLabelText("Annotations"));
    await user.selectOptions(within(dialog).getByLabelText("Expires"), "On a date…");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Pick the last day");
    expect(requests.filter((request) => request.method === "POST")).toHaveLength(0);
  });

  it("shows a key's tags, annotations, and when it was last used, to the minute", async () => {
    const tagged = {
      ...apiKeys[0],
      tags: ["team-data"],
      annotations: { "acme.com/cost-center": "4410" },
    };
    server.use(...apiKeyHandlers({ ...apiKeyList, objects: [tagged] }));
    renderManager();
    const production = await card("production_backend");
    expect(within(production).getByRole("list", { name: "Tags" })).toHaveTextContent("team-data");
    expect(within(production).getByRole("list", { name: "Annotations" })).toHaveTextContent("acme.com/cost-center");
    const lastUsed = new Date(tagged.lastUsedAt as string).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
    // the date and time, then how long ago, in one cell.
    expect(within(production).getByText((text) => text.startsWith(lastUsed))).toBeInTheDocument();
  });

  it("shows why a key could not be issued", async () => {
    const user = userEvent.setup();
    // the first handler that matches answers.
    server.use(
      http.post(API_KEYS_URL, () => HttpResponse.json({ error: "You may not issue a key." }, { status: 403 })),
      ...apiKeyHandlers(),
    );
    renderManager();
    await user.click(await screen.findByRole("button", { name: "Create key" }));
    const dialog = screen.getByRole("dialog", { name: "Create an API key" });
    // without a name, OK does nothing.
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await user.type(within(dialog).getByLabelText("Name"), "new_key");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("You may not issue a key.");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("revokes, activates and deletes keys", async () => {
    const user = userEvent.setup();
    const requests = recordRequests();
    server.use(...apiKeyHandlers());
    renderManager();
    await user.click(within(await card("production_backend")).getByRole("button", { name: "Revoke" }));
    await user.click(within(await card("old_prototype")).getByRole("button", { name: "Activate" }));
    await user.click(within(await card("nightly_batch")).getByRole("button", { name: "Delete" }));
    const confirm = screen.getByRole("dialog", { name: "Delete nightly_batch?" });
    await user.click(within(confirm).getByRole("button", { name: "OK" }));
    await screen.findByRole("heading", { name: "nightly_batch" });
    const changes = requests.filter((request) => request.method !== "GET");
    expect(changes).toEqual([
      { method: "PATCH", url: `${API_KEYS_URL}${apiKeys[0].keyId}/`, body: { isActive: false } },
      { method: "PATCH", url: `${API_KEYS_URL}${apiKeys[2].keyId}/`, body: { isActive: true } },
      { method: "DELETE", url: `${API_KEYS_URL}${apiKeys[1].keyId}/`, body: null },
    ]);
  });

  it("attaches and detaches budgets", async () => {
    const user = userEvent.setup();
    const requests = recordRequests();
    server.use(...apiKeyHandlers());
    renderManager();
    const production = await card("production_backend");
    const attach = within(production).getByRole("combobox", { name: "Attach a budget" });
    // the budget already attached is not offered again.
    expect(within(attach).queryByRole("option", { name: "daily_five_dollars" })).not.toBeInTheDocument();
    await user.selectOptions(attach, "million_tokens");
    await user.click(within(production).getByRole("button", { name: "Detach the budget daily_five_dollars" }));
    const changes = requests.filter((request) => request.method !== "GET");
    expect(changes.map((request) => `${request.method} ${request.url}`)).toEqual([
      `POST ${API_KEYS_URL}${apiKeys[0].keyId}/budgets/2/`,
      `DELETE ${API_KEYS_URL}${apiKeys[0].keyId}/budgets/1/`,
    ]);
  });

  it("shows why a change failed", async () => {
    const user = userEvent.setup();
    server.use(
      http.patch(`${API_KEYS_URL}:keyId/`, () => HttpResponse.json({ error: "Key not found." }, { status: 404 })),
      ...apiKeyHandlers(),
    );
    renderManager();
    await user.click(within(await card("production_backend")).getByRole("button", { name: "Revoke" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Key not found.");
  });

  it("says when there are no keys, and offers one only to who may issue it", async () => {
    server.use(...apiKeyHandlers({ ...apiKeyList, objects: [], canCreate: false }));
    renderManager({ emptyText: "This Proxy has no API keys." });
    expect(await screen.findByText(/This Proxy has no API keys\./)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create key" })).not.toBeInTheDocument();
  });

  it("shows why the keys could not be loaded", async () => {
    server.use(...apiKeyErrorHandlers);
    renderManager();
    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
  });
});
