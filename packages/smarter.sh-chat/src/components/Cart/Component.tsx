/**
 * The cart of an order Interview that takes its items from a Catalog, beneath the Interview's progress.
 *
 * At the order's cart step, the person says what they want in their own words, and the LLM fills the cart with tools
 * that the platform answers: the platform checks each line against the Catalog and computes every price. The cart
 * comes with each prompt's response, in the Interview's progress, so this component only displays it: a summary of its
 * items and subtotal, which opens to its lines. The person checks out with the cart step's own Check out button, or by
 * telling the LLM that they have everything.
 */
import { gettext, interpolate, ngettext } from "@/lib/i18n";
import { formatAmount } from "@/lib/orders";
import type { InterviewCart, InterviewCartLine } from "@/types";
import "@/components/Cart/styles.css";

interface CartProps {
  cart: InterviewCart;
}

/** What a line's item is made with: its options, what it leaves off, and the person's note, e.g. "Size: Large; no basil". */
function lineDetails(line: InterviewCartLine): string {
  const details = [...(line.options ?? [])];
  for (const removal of line.removals ?? []) {
    // Translators: an ingredient that a line of the cart leaves off, e.g. "no basil".
    details.push(interpolate(gettext("no %(ingredient)s"), { ingredient: removal }));
  }
  if (line.note) details.push(`"${line.note}"`);
  return details.join("; ");
}

/** How many items the cart holds: the sum of its lines' quantities. */
function itemCount(lines: InterviewCartLine[]): number {
  let count = 0;
  for (const line of lines) count += line.quantity;
  return count;
}

function CartLine({ line, currency }: { line: InterviewCartLine; currency: string }) {
  const details = lineDetails(line);
  return (
    <li className="smarter-chat-cart-line">
      <span className="smarter-chat-cart-item">
        {/* Translators: a line of the cart, e.g. "2 × Margherita". */}
        {interpolate(gettext("%(quantity)s × %(name)s"), { quantity: line.quantity, name: line.name })}
        {details && <span className="smarter-chat-cart-details">{details}</span>}
      </span>
      <span className="smarter-chat-cart-total">{formatAmount(line.total, currency)}</span>
    </li>
  );
}

function Cart({ cart }: CartProps) {
  const lines = cart.lines ?? [];
  if (lines.length === 0) {
    return <div className="smarter-chat-cart smarter-chat-cart-empty">{gettext("Your cart is empty.")}</div>;
  }
  const count = itemCount(lines);
  const subtotal = formatAmount(cart.subtotal, cart.currency);
  return (
    <details className="smarter-chat-cart">
      <summary>
        {interpolate(
          ngettext("Your cart: %(count)s item, %(subtotal)s", "Your cart: %(count)s items, %(subtotal)s", count),
          {
            count,
            subtotal,
          },
        )}
      </summary>
      <ul aria-label={gettext("Cart")}>
        {lines.map((line) => (
          <CartLine key={line.line_id} line={line} currency={cart.currency} />
        ))}
      </ul>
      <div className="smarter-chat-cart-subtotal">{interpolate(gettext("Subtotal: %(subtotal)s"), { subtotal })}</div>
    </details>
  );
}

export default Cart;
