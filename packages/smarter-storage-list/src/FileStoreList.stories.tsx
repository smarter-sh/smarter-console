import type { Meta, StoryObj } from "@storybook/react-vite";

import { fileStoreSession } from "@/mocks/fixtures";
import { fileStoreHandlers } from "@/mocks/handlers";

import { FileStoreList } from "@/FileStoreList";

/** The whole page, as the web console renders it, with its api mocked. */
const meta = {
  title: "Storage Lists/FileStoreList",
  component: FileStoreList,
  args: { sessionContext: fileStoreSession },
  parameters: { layout: "fullscreen", msw: { handlers: [...fileStoreHandlers()] } },
} satisfies Meta<typeof FileStoreList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  parameters: { msw: { handlers: fileStoreHandlers([], []) } },
};
