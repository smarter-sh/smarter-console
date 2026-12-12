import { footingProblems, tableCsv } from "@smarter/common/reports";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeModelCostDetail, makeModelCosts, sessionContext } from "@/mocks/fixtures";
import { modelCostDetailHandlers, modelCostsErrorHandlers, modelCostsHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { ModelCostReports } from ".";
import { modelCostDetailUrl, modelCostsUrl } from "./api";
import { modelChoice, parseModelChoice } from "./choice";
import { formatPrice, modelDetailTables, modelsTable, priceSourceName, providerPrices, unpricedTable } from "./tables";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

/** The paths and query strings that the apis were asked with. */
let requests: string[] = [];

beforeEach(() => {
  requests = [];
  server.events.removeAllListeners();
  server.events.on("request:start", ({ request }) => {
    const url = new URL(request.url);
    requests.push(`${url.pathname}${url.search}`);
  });
  server.use(...modelCostsHandlers(), ...modelCostDetailHandlers());
});

describe("the urls and the choice", () => {
  it("carry the range, and a model whatever its name", () => {
    expect(modelCostsUrl({})).toBe("/api/web/provider/reports/model-costs/");
    expect(modelCostsUrl({ granularity: "month", start: "2026-01-01", end: "2026-12-31" })).toBe(
      "/api/web/provider/reports/model-costs/?granularity=month&start=2026-01-01&end=2026-12-31",
    );
    const model = { providerId: 2, model: "meta-llama/llama-4" };
    expect(modelCostDetailUrl(model, { granularity: "day" })).toBe(
      "/api/web/provider/reports/model-costs/model/?provider=2&model=meta-llama%2Fllama-4",
    );
    expect(parseModelChoice(modelChoice(model))).toEqual(model);
    for (const choice of [null, "", "gpt-5-mini", "3-"]) expect(parseModelChoice(choice)).toBeNull();
  });
});

describe("the tables", () => {
  it("foot", () => {
    const report = makeModelCosts();
    expect(footingProblems([modelsTable(report)])).toEqual([]);
    expect(footingProblems(modelDetailTables(makeModelCostDetail()))).toEqual([]);
  });

  it("leave the cost of unpriced calls blank, and open only what has a report", () => {
    const onSelect = vi.fn();
    const table = modelsTable(makeModelCosts(), onSelect);
    expect(table.rows.map((row) => row[5].text)).toEqual(["$0.36", "$0.06", "$0.03", "—", "$0.00"]);
    expect(table.rows.map((row) => row[6].text)).toEqual(["80%", "13.3%", "6.7%", "0%", "0%"]);
    expect(table.rows.map((row) => row[1].text).slice(2)).toEqual(["(deleted Provider)", "second_example", ""]);
    for (const row of table.rows) row[0].onSelect?.();
    expect(onSelect.mock.calls.map(([model]) => model.model)).toEqual([
      "gpt-5-mini",
      "gpt-5-mini-2026-08-07",
      "meta-llama/llama-4",
    ]);
    expect(tableCsv(table).split("\n")[4]).toBe(
      "meta-llama/llama-4,second_example,4,400,200,,0,,4,2026-12-04T09:30:00Z",
    );
  });

  it("have no shares without any cost", () => {
    const report = makeModelCosts();
    report.totals.cost = 0;
    expect(modelsTable(report).rows[0][6].text).toBe("—");
  });

  it("list the unpriced models, the most calls first, and whether they have a price now", () => {
    const report = makeModelCosts();
    const deleted = { ...report.models[2], unpricedRequests: 1 };
    const table = unpricedTable({ ...report, models: [...report.models, deleted] });
    expect(table.rows.map((row) => [row[0].text, row[2].text, row[5].text])).toEqual([
      ["meta-llama/llama-4", "4", "No"],
      ["gpt-5-mini-2026-08-07", "2", "Yes"],
      ["retired-model", "1", "—"],
    ]);
  });

  it("show a model's users and accounts to those who see them", () => {
    const titles = (scope: "all" | "account" | "own") =>
      modelDetailTables(makeModelCostDetail({ scope })).map((table) => table.title);
    expect(titles("all")).toEqual(["Usage by account", "Usage by user", "Usage by source"]);
    expect(titles("account")).toEqual(["Usage by user", "Usage by source"]);
    expect(titles("own")).toEqual(["Usage by source"]);
  });

  it("write a price in full, and name who set it", () => {
    expect(formatPrice(0.075)).toBe("$0.075");
    expect(formatPrice(15)).toBe("$15.00");
    expect(priceSourceName("human")).toBe("A person");
    const { price } = makeModelCostDetail();
    expect(price && providerPrices(price)).toBe("$0.25 input, $2.00 output");
    expect(price && providerPrices({ ...price, inputPrice: null })).toBeNull();
  });
});

describe("ModelCostReports", () => {
  it("shows the unpriced models first, then what each model cost", async () => {
    render(<ModelCostReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("article", { name: "Model costs" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("6 calls have no cost");
    expect(screen.getByRole("link", { name: "Set the LLM prices" })).toHaveAttribute(
      "href",
      "/admin/account/llmprices/",
    );
    const headings = screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["Unpriced models", "Cost by model", "Usage by period"]);
    expect(screen.getByRole("group", { name: "Unpriced calls" })).toHaveTextContent("6");
    expect(screen.queryByText("This table doesn't foot.")).not.toBeInTheDocument();
  });

  it("says nothing of unpriced models when every model has a price, nor offers the prices to others", async () => {
    const report = makeModelCosts({ scope: "own", pricesUrl: null });
    const [priced] = report.models;
    server.use(
      ...modelCostsHandlers({ ...report, models: [priced], totals: { ...report.totals, unpricedRequests: 0 } }),
    );
    render(<ModelCostReports sessionContext={sessionContext} />);
    expect(await screen.findByText("Your own calls only.")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Set the LLM prices" })).not.toBeInTheDocument();
  });

  it("warns of a model that lost its price", async () => {
    const report = makeModelCosts();
    const [priced] = report.models;
    const models = [{ ...priced, isPriced: false }];
    server.use(...modelCostsHandlers({ ...report, models, totals: { ...report.totals, unpricedRequests: 0 } }));
    render(<ModelCostReports sessionContext={sessionContext} />);
    expect(await screen.findByRole("status")).toHaveTextContent("A model without an LLM price has no cost");
  });

  it("opens a model with the range, and returns to it", async () => {
    const user = userEvent.setup();
    render(<ModelCostReports sessionContext={sessionContext} />);
    await user.selectOptions(screen.getByLabelText("Period"), "month");
    await user.type(screen.getByLabelText("From"), "2026-01-01");
    await screen.findByRole("article", { name: "Model costs" });
    await user.click(within(screen.getAllByRole("table")[1]).getByRole("button", { name: "gpt-5-mini-2026-08-07" }));
    expect(await screen.findByRole("article", { name: "gpt-5-mini-2026-08-07" })).toBeInTheDocument();
    expect(requests.at(-1)).toBe(
      "/api/web/provider/reports/model-costs/model/?granularity=month&start=2026-01-01&provider=1" +
        "&model=gpt-5-mini-2026-08-07",
    );
    expect(screen.getByText("$0.6875")).toBeInTheDocument();
    expect(screen.getByText("Priced as")).toBeInTheDocument();
    expect(screen.getByText("The Smarter LLM Price Checker")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "The provider's price page" })).toHaveAttribute(
      "href",
      "https://example.com/pricing",
    );
    await user.click(screen.getByRole("button", { name: /Back to every model/ }));
    expect(await screen.findByRole("article", { name: "Model costs" })).toBeInTheDocument();
    expect(screen.getByLabelText("From")).toHaveValue("2026-01-01");
  });

  it("says that a model has no price, and links to no page that isn't on the web", async () => {
    const { price } = makeModelCostDetail();
    const choice = { choice: "1-gpt-5-mini", onChoose: () => undefined };
    server.use(...modelCostDetailHandlers(makeModelCostDetail({ scope: "own", price: null, pricesUrl: null })));
    const { unmount } = render(<ModelCostReports sessionContext={sessionContext} {...choice} />);
    expect(await screen.findByRole("status")).toHaveTextContent("This model has no LLM price");
    expect(screen.getByText("Your own calls only.")).toBeInTheDocument();
    unmount();
    const odd = { ...price!, model: "gpt-5-mini-2026-08-07", sourceUrl: "javascript:alert(1)", checkedAt: null };
    server.use(...modelCostDetailHandlers(makeModelCostDetail({ price: odd })));
    render(<ModelCostReports sessionContext={sessionContext} {...choice} />);
    expect(await screen.findByText("Never")).toBeInTheDocument();
    expect(screen.queryByText("Priced as")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "The provider's price page" })).not.toBeInTheDocument();
  });

  it("shows the api's errors", async () => {
    server.use(...modelCostsErrorHandlers);
    const { unmount } = render(<ModelCostReports sessionContext={sessionContext} />);
    expect(await screen.findByText("start must not be after end.")).toBeInTheDocument();
    unmount();
    render(<ModelCostReports sessionContext={sessionContext} choice="9-gpt-5-mini" onChoose={() => undefined} />);
    expect(await screen.findByText("Provider 9 not found.")).toBeInTheDocument();
  });
});
