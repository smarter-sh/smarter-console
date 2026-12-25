import type { Meta, StoryObj } from "@storybook/react-vite";

import { databaseSession } from "@/mocks/fixtures";
import { databaseHandlers, ownerHandlers } from "@/mocks/handlers";

import { DatabaseList } from "@/DatabaseList";

/** The whole page, as the web console renders it, with its api mocked. */
const meta = {
  title: "Storage Lists/DatabaseList",
  component: DatabaseList,
  args: { sessionContext: databaseSession },
  parameters: { layout: "fullscreen", msw: { handlers: [...databaseHandlers(), ...ownerHandlers] } },
} satisfies Meta<typeof DatabaseList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  parameters: { msw: { handlers: databaseHandlers([], []) } },
};
