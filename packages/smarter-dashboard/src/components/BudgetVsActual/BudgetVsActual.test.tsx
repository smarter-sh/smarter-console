import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { appContext, chartedBudgets, sessionContext } from "@/mocks/fixtures";
import { budgetsHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import BudgetVsActual from "@/components/BudgetVsActual/BudgetVsActual";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

const apiUrl = appContext.budgetsApiUrl;
const chartUrl = `${apiUrl}chart/`;

describe("BudgetVsActual", () => {
  it("is hidden from a user to whom no budget applies", async () => {
    let asked = false;
    server.use(
      http.post(chartUrl, () => {
        asked = true;
        return HttpResponse.json([]);
      }),
    );
    const { container } = render(<BudgetVsActual sessionContext={sessionContext} apiUrl={apiUrl} />);
    await vi.waitFor(() => expect(asked).toBe(true));
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("names a single budget in its subtitle", async () => {
    server.use(
      http.post(chartUrl, () => HttpResponse.json([chartedBudgets[1]])),
      ...budgetsHandlers,
    );
    render(<BudgetVsActual sessionContext={sessionContext} apiUrl={apiUrl} />);
    expect(await screen.findByText("daily_token_budget — Proxy openai")).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.queryByRole("combobox")).not.toBeInTheDocument());
  });

  it("says that it charts each budget, when there are several", async () => {
    server.use(...budgetsHandlers);
    render(<BudgetVsActual sessionContext={sessionContext} apiUrl={apiUrl} />);
    expect(await screen.findByRole("combobox", { name: "Budget" })).toBeInTheDocument();
    expect(screen.getByText("Spending against each budget's limit")).toBeInTheDocument();
  });
});
