/**
 * An order's items: a multiple choice question whose options have a price or a quantity, from an Interview whose mode
 * is order. Each item has a stepper that sets how many of it the person wants, up to its max_quantity, and the order's
 * total is shown as it changes. None is required.
 *
 * The answer picks an item's number once for each one ordered, e.g. [1, 1, 3] for two of the first item and one of the
 * third, which is how the platform reads quantities.
 */
import { useState, type FormEvent } from "react";

import { gettext, interpolate } from "@/lib/i18n";
import { formatPrice, picksOf, quantitiesOf } from "@/lib/orders";
import type { ContentChoice as ContentChoiceType, ContentChoiceOption } from "@/types";

interface OrderProps {
  choice: ContentChoiceType;
  isOpen: boolean;
  onPick: (picks: number[], other?: string) => void;
}

interface ItemProps {
  option: ContentChoiceOption;
  quantity: number;
  canAdd: boolean;
  isOpen: boolean;
  onChange: (quantity: number) => void;
}

/** One item: its title, its price, and the stepper that sets its quantity. */
function Item({ option, quantity, canAdd, isOpen, onChange }: ItemProps) {
  const { title, price, currency } = option;
  const most = option.max_quantity ?? 1;
  // Translators: the button that removes one of an item from an order, e.g. "One less Margherita".
  const lessLabel = interpolate(gettext("One less %(item)s"), { item: title });
  // Translators: the button that adds one of an item to an order, e.g. "One more Margherita".
  const moreLabel = interpolate(gettext("One more %(item)s"), { item: title });
  return (
    <li className={`smarter-chat-order-item ${quantity > 0 ? "smarter-chat-choice-picked" : ""}`}>
      <span className="smarter-chat-order-title" dir="auto">
        {title}
      </span>
      {price != null && <span className="smarter-chat-order-price">{formatPrice(price, currency)}</span>}
      <span className="smarter-chat-order-stepper">
        {isOpen && (
          <button
            type="button"
            aria-label={lessLabel}
            title={lessLabel}
            disabled={quantity === 0}
            onClick={() => onChange(quantity - 1)}
          >
            −
          </button>
        )}
        <output aria-label={interpolate(gettext("How many %(item)s"), { item: title })}>{quantity}</output>
        {isOpen && (
          <button
            type="button"
            aria-label={moreLabel}
            title={moreLabel}
            disabled={quantity >= most || !canAdd}
            onClick={() => onChange(quantity + 1)}
          >
            +
          </button>
        )}
      </span>
    </li>
  );
}

function Order({ choice, isOpen, onPick }: OrderProps) {
  const count = choice.options.length;
  const [quantities, setQuantities] = useState<number[]>(() => quantitiesOf(choice.answer?.picks ?? [], count));
  const items = quantities.reduce((sum, quantity) => sum + quantity, 0);
  const canAdd = items < choice.max_picks;
  let total = 0;
  quantities.forEach((quantity, index) => {
    total += quantity * (choice.options[index].price ?? 0);
  });
  const currency = choice.options.find((option) => option.currency)?.currency;
  const hasPrices = choice.options.some((option) => option.price != null);

  const change = (index: number, quantity: number) => {
    setQuantities(quantities.map((each, position) => (position === index ? quantity : each)));
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isOpen) onPick(picksOf(quantities));
  };

  return (
    <form onSubmit={handleSubmit} className="smarter-chat-order">
      <ul>
        {choice.options.map((option, index) => (
          <Item
            key={index}
            option={option}
            quantity={quantities[index]}
            canAdd={canAdd}
            isOpen={isOpen}
            onChange={(quantity) => change(index, quantity)}
          />
        ))}
      </ul>
      {hasPrices && (
        <p className="smarter-chat-order-total">
          {/* Translators: the total price of an order, e.g. "Total: €29.00". */}
          {interpolate(gettext("Total: %(total)s"), { total: formatPrice(total, currency) })}
        </p>
      )}
      {isOpen && (
        <div className="smarter-chat-choice-actions">
          <button type="submit">
            {/* Translators: the button that sends the person's answer to a question. */}
            {gettext("Answer")}
          </button>
        </div>
      )}
    </form>
  );
}

export default Order;
