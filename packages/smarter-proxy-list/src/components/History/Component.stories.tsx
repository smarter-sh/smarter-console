import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeObject, sessionContext } from "@/mocks/fixtures";
import { historyHandlers } from "@/mocks/handlers";

import History from "@/components/History/Component";

/** The History tab of a Proxy's detail: its requests, newest first, a page at a time. */
const meta = {
  title: "Proxy List/History",
  component: History,
  args: { sessionContext, object: makeObject(1), onRequery: () => {} },
  parameters: { msw: { handlers: historyHandlers() } },
} satisfies Meta<typeof History>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two pages of requests. */
export const Default: Story = {};
