import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PrintableReport } from "./document";
import * as print from "./print";

describe("PrintableReport", () => {
  it("prints itself alone, with its print title", async () => {
    const printElement = vi.spyOn(print, "printElement").mockImplementation(() => {});
    render(
      <PrintableReport heading="Accounts" printTitle="Accounts, November 2026" details={<p>Every account.</p>}>
        <p>The body.</p>
      </PrintableReport>,
    );
    const report = screen.getByRole("article", { name: "Accounts" });
    expect(within(report).getByRole("heading", { name: "Accounts" })).toBeInTheDocument();
    expect(within(report).getByText("Every account.")).toBeInTheDocument();
    expect(within(report).getByText("The body.")).toBeInTheDocument();
    await userEvent.click(within(report).getByRole("button", { name: "Print" }));
    expect(printElement).toHaveBeenCalledWith(report, "Accounts, November 2026");
    printElement.mockRestore();
  });
});
