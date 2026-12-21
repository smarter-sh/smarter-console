import type { Meta, StoryObj } from "@storybook/react-vite";

import Cart from "@/components/Cart/Component";
import { orderProgress } from "@/mocks/fixtures";
import type { InterviewCart } from "@/types";

/** The cart of an order Interview that takes its items from a Catalog, beneath the Interview's progress. */
const meta = {
  title: "Smarter Chat/Cart",
  component: Cart,
  args: { cart: orderProgress.cart as InterviewCart },
} satisfies Meta<typeof Cart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two large margheritas, one without basil, and two colas. */
export const Filled: Story = {};

/** The cart before the person orders anything. */
export const Empty: Story = { args: { cart: { currency: "CAD", subtotal: "0.00" } } };
