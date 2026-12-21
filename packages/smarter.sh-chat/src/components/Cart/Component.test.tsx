import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import Cart from "@/components/Cart/Component";
import InterviewProgress from "@/components/InterviewProgress/Component";
import { formatAmount } from "@/lib/orders";
import { orderProgress } from "@/mocks/fixtures";
import type { InterviewCart } from "@/types";

const cart = orderProgress.cart as InterviewCart;

describe("Cart", () => {
  it("sums up the items and the subtotal, and opens to the lines", async () => {
    render(<Cart cart={cart} />);
    const summary = screen.getByText(`Your cart: 4 items, ${formatAmount("37.50", "CAD")}`);
    expect(screen.getByRole("list", { hidden: true, name: "Cart" })).not.toBeVisible();
    await userEvent.click(summary);
    const lines = within(screen.getByRole("list", { name: "Cart" })).getAllByRole("listitem");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toHaveTextContent("1 × Margherita");
    expect(lines[1]).toHaveTextContent("Size: Large; Extra toppings: Mushrooms; no basil");
    expect(lines[2]).toHaveTextContent("2 × Cola");
    expect(lines[2]).toHaveTextContent(formatAmount("4.00", "CAD"));
    expect(screen.getByText(`Subtotal: ${formatAmount("37.50", "CAD")}`)).toBeInTheDocument();
  });

  it("counts one item, and shows a line's note", () => {
    const line = { ...(cart.lines ?? [])[2], quantity: 1, total: "2.00", note: "no ice" };
    render(<Cart cart={{ currency: "CAD", lines: [line], subtotal: "2.00" }} />);
    expect(screen.getByText(`Your cart: 1 item, ${formatAmount("2.00", "CAD")}`)).toBeInTheDocument();
    expect(screen.getByText('"no ice"')).toBeInTheDocument();
  });

  it("says when the cart is empty", () => {
    render(<Cart cart={{ currency: "CAD", subtotal: "0" }} />);
    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
  });
});

describe("InterviewProgress with a cart", () => {
  it("shows an order's cart beneath its progress, while the order runs", () => {
    const { rerender } = render(<InterviewProgress progress={orderProgress} />);
    expect(screen.getByRole("progressbar", { name: "Order progress" })).toBeInTheDocument();
    expect(screen.getByText(/Your cart: 4 items/)).toBeInTheDocument();
    rerender(<InterviewProgress progress={{ ...orderProgress, status: "finished", answered: 2 }} />);
    expect(screen.queryByText(/Your cart/)).not.toBeInTheDocument();
  });

  it("leaves out a cart that isn't one", () => {
    render(
      <InterviewProgress progress={{ ...orderProgress, cart: { currency: "CAD" } as unknown as InterviewCart }} />,
    );
    expect(screen.queryByText(/Your cart/)).not.toBeInTheDocument();
  });
});
