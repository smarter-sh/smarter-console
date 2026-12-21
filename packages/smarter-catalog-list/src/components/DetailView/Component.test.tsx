import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeObject, ownedObjects, sessionContext } from "@/mocks/fixtures";

import DetailView from "@/components/DetailView/Component";

describe("DetailView", () => {
  it("shows the Catalog's description, what it sells, its items, its modifier groups and its metadata", () => {
    render(<DetailView sessionContext={sessionContext} object={makeObject(1)} onRequery={() => {}} />);
    expect(screen.getByText("An example, number 1.")).toBeInTheDocument();
    for (const title of ["What it sells", "Items", "Modifier groups", "Metadata"]) {
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    }
    expect(screen.getAllByText("CAD").length).toBeGreaterThan(0);
    // an item's price, its category's name and the choices that it offers.
    expect(screen.getByText("12.00 CAD · Pizzas · choices: size, toppings")).toBeInTheDocument();
    expect(screen.getByText("2.00 CAD · Drinks")).toBeInTheDocument();
    // a group's picks, its pricing, and each option, with one that isn't available.
    expect(screen.getByText("pick 1 to 1, sets the price: Medium 12.00 CAD, Large 15.50 CAD")).toBeInTheDocument();
    expect(
      screen.getByText("pick 0 to 3, adds to the price: Mushrooms 1.25 CAD, Olives 1.00 CAD (not available)"),
    ).toBeInTheDocument();
    expect(screen.getByText("admin@example.com")).toBeInTheDocument();
  });

  it("shows an item that isn't available, and no modifier groups when there are none", () => {
    render(<DetailView sessionContext={sessionContext} object={ownedObjects[1]} onRequery={() => {}} />);
    expect(screen.getByText("39.90 EUR · not available")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Modifier groups" })).not.toBeInTheDocument();
  });

  it("shows a category's id when the Catalog has no category of that id", () => {
    const catalog = makeObject(1, { items: [{ id: "tea", name: "Tea", category: "hot_drinks", price: "3" }] });
    render(<DetailView sessionContext={sessionContext} object={catalog} onRequery={() => {}} />);
    expect(screen.getByText("3 CAD · hot_drinks")).toBeInTheDocument();
  });

  it("narrows the list by a tag that is clicked", async () => {
    const onTag = vi.fn();
    render(
      <DetailView
        sessionContext={sessionContext}
        object={makeObject(1)}
        onRequery={() => {}}
        filtering={{ tags: [], annotations: [], onTag, onAnnotation: vi.fn() }}
      />,
    );
    await userEvent.setup().click(screen.getByRole("button", { name: "example" }));
    expect(onTag).toHaveBeenCalledWith("example");
  });
});
