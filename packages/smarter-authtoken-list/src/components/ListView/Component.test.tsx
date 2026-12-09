import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeObject, ownedObjects, sessionContext } from "@/mocks/fixtures";

import ListView from "@/components/ListView/Component";

describe("ListView", () => {
  it("shows a row for each object", async () => {
    render(
      <ListView
        isLoading={false}
        ghostRows={3}
        sessionContext={sessionContext}
        objects={ownedObjects}
        onRequery={() => {}}
      />,
    );
    for (const object of ownedObjects) {
      expect(await screen.findByRole("row", { name: new RegExp(object.name) })).toBeInTheDocument();
    }
  });

  it("sorts by every column but Operations, with the list api's sort fields", async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    const sortFields = [
      "name",
      "description",
      "tags",
      "owner",
      "resourceScope",
      "lastUsedAt",
      "expiresAt",
      "createdAt",
      "updatedAt",
      "isActive",
    ];
    render(
      <ListView
        isLoading={false}
        ghostRows={3}
        sessionContext={sessionContext}
        objects={ownedObjects}
        onRequery={() => {}}
        sorting={{ ordering: "", sortFields, onSort }}
      />,
    );
    const headers = screen.getAllByRole("columnheader");
    const sortable = headers.filter((header) => within(header).queryByRole("button"));
    expect(sortable).toHaveLength(sortFields.length);
    expect(headers[headers.length - 1]).toHaveTextContent("Operations");
    await user.click(screen.getByRole("button", { name: "Last used" }));
    expect(onSort).toHaveBeenCalledWith("lastUsedAt");
  });

  it("shows a key's tags, which narrow the list, its scope, and when it expires", async () => {
    const user = userEvent.setup();
    const onTag = vi.fn();
    const tagged = makeObject(200, {
      name: "tagged_key",
      tags: ["team-data"],
      resourceScope: "proxy-rc2x",
      expiresAt: "2030-01-31T00:00:00Z",
      lastUsedAt: null,
    });
    render(
      <ListView
        isLoading={false}
        ghostRows={3}
        sessionContext={sessionContext}
        objects={[tagged]}
        onRequery={() => {}}
        filtering={{ tags: [], annotations: [], onTag, onAnnotation: () => {} }}
      />,
    );
    const row = within(await screen.findByRole("row", { name: /tagged_key/ }));
    await user.click(row.getByRole("button", { name: /team-data/ }));
    expect(onTag).toHaveBeenCalledWith("team-data");
    expect(row.getByText("proxy-rc2x")).toBeInTheDocument();
    expect(row.getByText("Never")).toBeInTheDocument();
  });

  it("shows skeleton rows while loading", () => {
    render(<ListView isLoading ghostRows={4} sessionContext={sessionContext} objects={[]} onRequery={() => {}} />);
    // the header row, and a skeleton row for each of the ghostRows.
    expect(screen.getAllByRole("row")).toHaveLength(1 + 4);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  const manyObjects = Array.from({ length: 12 }, (_, idx) => makeObject(100 + idx));

  function renderMany() {
    return render(
      <ListView
        isLoading={false}
        ghostRows={3}
        sessionContext={sessionContext}
        objects={manyObjects}
        onRequery={() => {}}
      />,
    );
  }

  it("renders a long list in chunks", async () => {
    renderMany();
    // the header row, and the first chunk of rows, then the rest.
    expect(screen.getAllByRole("row")).toHaveLength(1 + 5);
    await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(1 + manyObjects.length));
  });

  it("schedules the chunks with requestIdleCallback when the browser has it", async () => {
    const cancelIdleCallback = vi.fn();
    vi.stubGlobal("requestIdleCallback", (callback: () => void) => setTimeout(callback, 0));
    vi.stubGlobal("cancelIdleCallback", cancelIdleCallback);
    try {
      const { unmount } = renderMany();
      await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(1 + manyObjects.length));
      unmount();
      expect(cancelIdleCallback).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("logs a list that isn't an array", () => {
    const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
    render(
      <ListView
        isLoading
        ghostRows={1}
        sessionContext={sessionContext}
        objects={undefined as never}
        onRequery={() => {}}
      />,
    );
    expect(debug).toHaveBeenCalledWith(expect.stringContaining("objects length: N/A"));
  });
});
