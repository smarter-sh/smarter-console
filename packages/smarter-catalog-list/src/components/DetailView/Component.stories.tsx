import type { Meta, StoryObj } from "@storybook/react-vite";

import { ownedObjects, sessionContext } from "@/mocks/fixtures";
import { actionHandlers } from "@/mocks/handlers";

import DetailView from "@/components/DetailView/Component";

/** The Details tab of a Catalog's detail, which opens when a row of the list is chosen. */
const meta = {
  title: "Catalog List/DetailView",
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

/** A Catalog with no categories or choices, and an item that isn't available. */
export const NoChoices: Story = { args: { object: ownedObjects[1] } };
