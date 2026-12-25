import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { DatabaseList } from "@/DatabaseList";
import { DATABASES_API_URL } from "@/lib/api";
import { databaseSession, login, makeScript, scripts } from "@/mocks/fixtures";
import { databaseHandlers, ownerHandlers } from "@/mocks/handlers";
import { resourceDetailHandler } from "@test/resourceDetail";
import { server } from "@test/server";

const SCRIPTS_URL = `${DATABASES_API_URL}scripts/:id/`;
const APPROVE_URL = `${DATABASES_API_URL}scripts/:id/approve/:number/`;

/** Renders the list, and opens a database's detail. */
async function openDetail(name = "clinic_appointments_1", tab?: string) {
  const user = userEvent.setup();
  render(<DatabaseList sessionContext={databaseSession} />);
  if (tab) await user.click(await screen.findByRole("button", { name: tab }));
  await user.click(await screen.findByText(name));
  const detail = within(await screen.findByRole("dialog", { name }));
  return { user, detail };
}

describe("DatabaseList", () => {
  // the list keeps the open detail in the page's url, from which the next test's list would open it again.
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("shows how full each database is, and when its data is deleted", async () => {
    server.use(...databaseHandlers());
    render(<DatabaseList sessionContext={databaseSession} />);

    expect(await screen.findByRole("row", { name: /clinic_appointments_1.*Dec 12, 2026/ })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /clinic_appointments_2.*Never/ })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /clinic_appointments_3.*Full/ })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /clinic_appointments_4.*Being created/ })).toBeInTheDocument();
  });

  it("shows the owner their password only when they ask for it", async () => {
    server.use(...databaseHandlers(), ...ownerHandlers, resourceDetailHandler());
    const { user, detail } = await openDetail();

    expect(detail.queryByText(login.password)).not.toBeInTheDocument();
    await user.click(detail.getByRole("button", { name: "Show my login" }));
    expect(await detail.findByText(login.password)).toBeInTheDocument();
    expect(detail.getByText("3306")).toBeInTheDocument();
    expect(detail.getByRole("button", { name: "Copy the password" })).toBeInTheDocument();
  });

  it("emails the owner a backup", async () => {
    server.use(...databaseHandlers(), ...ownerHandlers, resourceDetailHandler());
    const { user, detail } = await openDetail();

    await user.click(detail.getByRole("button", { name: "Email me a backup" }));
    expect(await detail.findByRole("status")).toHaveTextContent("will arrive by email");
    expect(detail.getByRole("button", { name: "Email me a backup" })).toBeDisabled();
  });

  it("says why there is no login or backup", async () => {
    const refuse = () => HttpResponse.json({ error: "The database isn't ready." }, { status: 409 });
    server.use(
      http.post(`${DATABASES_API_URL}login/:id/`, refuse),
      http.post(`${DATABASES_API_URL}backup/:id/`, refuse),
      ...databaseHandlers(),
      resourceDetailHandler(),
    );
    const { user, detail } = await openDetail();

    await user.click(detail.getByRole("button", { name: "Show my login" }));
    await user.click(detail.getByRole("button", { name: "Email me a backup" }));
    await waitFor(() => expect(detail.getAllByRole("alert")).toHaveLength(2));
  });

  it("gives somebody who shares a database neither its login nor its scripts", async () => {
    server.use(...databaseHandlers(), resourceDetailHandler());
    const { detail } = await openDetail("shared_database", "Shared Databases");

    expect(detail.getByText("Your app's connection")).toBeInTheDocument();
    expect(detail.queryByRole("button", { name: "Show my login" })).not.toBeInTheDocument();
    expect(detail.queryByRole("tab", { name: /SQL Scripts/ })).not.toBeInTheDocument();
  });

  it("offers no login to a database that is still being created", async () => {
    server.use(...databaseHandlers(), resourceDetailHandler());
    const { detail } = await openDetail("clinic_appointments_4");
    expect(detail.queryByRole("button", { name: "Show my login" })).not.toBeInTheDocument();
  });

  it("runs a script that the owner read and approved", async () => {
    let approved = false;
    let body: unknown = null;
    server.use(
      http.post(APPROVE_URL, async ({ request }) => {
        body = await request.json();
        approved = true;
        return HttpResponse.json({ ...scripts[1], status: "approved" });
      }),
      http.post(SCRIPTS_URL, () =>
        HttpResponse.json({ scripts: approved ? [scripts[0], { ...scripts[1], status: "done" }] : scripts }),
      ),
      ...databaseHandlers(),
      resourceDetailHandler(),
    );
    const { user, detail } = await openDetail();
    await user.click(detail.getByRole("tab", { name: /SQL Scripts/ }));

    expect(await detail.findByText("Waiting for you")).toBeInTheDocument();
    await user.click(detail.getByRole("button", { name: "Approve and run" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Run 002-add_notes.sql?" }));
    await user.click(dialog.getByRole("button", { name: "OK" }));

    await waitFor(() => expect(detail.getAllByText("Done")).toHaveLength(2));
    expect(body).toEqual({ sql: scripts[1].sql });
    expect(screen.queryByRole("dialog", { name: /Run 002/ })).not.toBeInTheDocument();
  });

  it("says why a script couldn't be approved, and lets the owner step back", async () => {
    const error = "Script 2 has changed since you read it. Read it again.";
    server.use(
      http.post(APPROVE_URL, () => HttpResponse.json({ error }, { status: 409 })),
      ...databaseHandlers(),
      ...ownerHandlers,
      resourceDetailHandler(),
    );
    const { user, detail } = await openDetail();
    await user.click(detail.getByRole("tab", { name: /SQL Scripts/ }));
    await user.click(await detail.findByRole("button", { name: "Approve and run" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Run 002-add_notes.sql?" }));
    await user.click(dialog.getByRole("button", { name: "OK" }));

    expect(await dialog.findByText(error)).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: /Run 002/ })).not.toBeInTheDocument();
  });

  it("shows each script's state, and a failed one's error", async () => {
    const states = [
      makeScript(1, { status: "running" }),
      makeScript(2, { status: "approved" }),
      makeScript(3, { status: "failed", error: "Table 'appointments' already exists" }),
    ];
    server.use(
      http.post(SCRIPTS_URL, () => HttpResponse.json({ scripts: states })),
      ...databaseHandlers(),
      resourceDetailHandler(),
    );
    const { user, detail } = await openDetail();
    await user.click(detail.getByRole("tab", { name: /SQL Scripts/ }));

    expect(await detail.findByText("Running")).toBeInTheDocument();
    expect(detail.getByText("Approved")).toBeInTheDocument();
    expect(detail.getByRole("alert")).toHaveTextContent("already exists");
    expect(detail.queryByRole("button", { name: "Approve and run" })).not.toBeInTheDocument();
  });

  it("says that there are no scripts, or that they can't be read", async () => {
    let fails = false;
    server.use(
      http.post(SCRIPTS_URL, () =>
        fails ? HttpResponse.json({ error: "Unavailable" }, { status: 500 }) : HttpResponse.json({ scripts: [] }),
      ),
      ...databaseHandlers(),
      resourceDetailHandler(),
    );
    const { user, detail } = await openDetail();
    await user.click(detail.getByRole("tab", { name: /SQL Scripts/ }));
    expect(await detail.findByText(/There are no scripts yet/)).toBeInTheDocument();

    fails = true;
    await user.keyboard("{Escape}");
    await user.click(await screen.findByText("clinic_appointments_2"));
    const other = within(await screen.findByRole("dialog", { name: "clinic_appointments_2" }));
    await user.click(other.getByRole("tab", { name: /SQL Scripts/ }));
    expect(await other.findByText("Unavailable")).toBeInTheDocument();
  });
});
