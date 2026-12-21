import type { Meta, StoryObj } from "@storybook/react-vite";

import { ownedObjects, sessionContext } from "@/mocks/fixtures";
import { actionHandlers } from "@/mocks/handlers";

import DetailView from "@/components/DetailView/Component";

/** The Details tab of an Interview's detail, which opens when a row of the list is chosen. */
const meta = {
  title: "Interview List/DetailView",
  component: DetailView,
  args: {
    sessionContext,
    object: ownedObjects[0],
    onRequery: () => {},
  },
  parameters: { msw: { handlers: actionHandlers } },
} satisfies Meta<typeof DetailView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** An order, whose answers go to the LLMClient's place_order tool. */
export const Order: Story = { args: { object: ownedObjects[1] } };
