import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { integerCell, nameCell, totalsRow, type ReportTable } from "./reports";
import { ReportTableView } from "./tables";

const TABLE: ReportTable = {
  title: "Usage by key",
  csvName: "usage-by-key",
  columns: [
    { header: "Key", csvHeader: "name" },
    { header: "Requests", csvHeader: "requests", numeric: true },
  ],
  rows: [
    [nameCell("a"), integerCell(2)],
    [nameCell("b"), integerCell(3)],
  ],
  totals: null,
  empty: "None.",
};

describe("ReportTableView", () => {
  it("gives a table without totals a totals row of its rows' sums", () => {
    render(<ReportTableView table={TABLE} fileName="usage.csv" />);
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows.at(-1)).toHaveTextContent("Total5");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says which columns don't foot", () => {
    render(<ReportTableView table={{ ...TABLE, totals: totalsRow([integerCell(6)]) }} fileName="usage.csv" />);
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows.at(-1)).toHaveTextContent("Total6");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This table doesn't foot.Requests: the rows add up to 5, but the total is 6.",
    );
  });

  it("shows a cell that opens what it names as a button", async () => {
    const onSelect = vi.fn();
    const rows = [[{ ...nameCell("a"), onSelect }, integerCell(2)]];
    render(<ReportTableView table={{ ...TABLE, rows }} fileName="usage.csv" />);
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Total" })).not.toBeInTheDocument();
  });
});
