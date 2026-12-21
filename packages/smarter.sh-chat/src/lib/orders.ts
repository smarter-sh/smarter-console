/**
 * The arithmetic of an order's items: whether a question is an order's, how its picks become quantities and back, and
 * how a price is written. See components/ContentChoice/Order.
 */
import type { ContentChoice } from "@/types";

/** Whether a question is an order's: one of its options has a price or a quantity. */
export function isOrder(choice: ContentChoice): boolean {
  return choice.options.some((option) => option.price != null || option.max_quantity != null);
}

/** An amount of money in the option's currency, as the person's language writes it, or a plain number without one. */
export function formatPrice(amount: number, currency?: string | null): string {
  if (!currency) return amount.toFixed(2);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    // a currency code that the browser doesn't know.
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * An amount of money that the platform sends as an exact decimal string, e.g. "35.50" for a cart's subtotal, as the
 * person's language writes it. The platform computes every amount, so the string is converted to a number only to be
 * written, never to be added up.
 */
export function formatAmount(amount: string, currency: string): string {
  const value = Number(amount);
  if (Number.isNaN(value)) return `${amount} ${currency}`;
  return formatPrice(value, currency);
}

/** How many of each item the picks order, by the item's number. */
export function quantitiesOf(picks: number[], count: number): number[] {
  const quantities = new Array<number>(count).fill(0);
  for (const number of picks) {
    if (number >= 1 && number <= count) quantities[number - 1] += 1;
  }
  return quantities;
}

/** The picks that order these quantities: each item's number, once for each one, in the order of the items. */
export function picksOf(quantities: number[]): number[] {
  const picks: number[] = [];
  quantities.forEach((quantity, index) => {
    for (let each = 0; each < quantity; each += 1) picks.push(index + 1);
  });
  return picks;
}
