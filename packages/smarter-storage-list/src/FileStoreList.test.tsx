import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { FileStoreList } from "@/FileStoreList";
import { fileStoreSession } from "@/mocks/fixtures";
import { fileStoreHandlers } from "@/mocks/handlers";
import { resourceDetailHandler } from "@test/resourceDetail";
import { server } from "@test/server";

describe("FileStoreList", () => {
  // the list keeps the open detail in the page's url, from which the next test's list would open it again.
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("lists your own, with their status, and those shared with you", async () => {
    server.use(...fileStoreHandlers());
    const user = userEvent.setup();
    render(<FileStoreList sessionContext={fileStoreSession} />);

    const row = await screen.findByRole("row", { name: /clinic_documents_1/ });
    expect(within(row).getByText("Ready")).toBeInTheDocument();
    expect(within(row).getByText("125 MB of 500 MB")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /clinic_documents_2.*Failed/ })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /clinic_documents_3.*Data deleted/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Shared File Stores" }));
    expect(await screen.findByRole("row", { name: /shared_file_store/ })).toBeInTheDocument();
  });

  it("opens the detail of a file store, which says why it failed", async () => {
    server.use(...fileStoreHandlers(), resourceDetailHandler());
    const user = userEvent.setup();
    render(<FileStoreList sessionContext={fileStoreSession} />);

    await user.click(await screen.findByText("clinic_documents_2"));
    const detail = within(await screen.findByRole("dialog", { name: "clinic_documents_2" }));
    expect(detail.getByText("The storage service didn't answer.")).toBeInTheDocument();
    expect(detail.getByText("After 180 days without use")).toBeInTheDocument();
  });
});
