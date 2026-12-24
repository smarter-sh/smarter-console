import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { TourDialog } from "./TourDialog";

/** App Builder's introduction. */
const meta = {
  title: "App Builder/Tour",
  component: TourDialog,
  args: { onClose: fn(), onShowWindows: fn() },
} satisfies Meta<typeof TourDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On an app's page, which it then shows around. */
export const Default: Story = {};

/** On the list of apps. */
export const WithoutWindows: Story = { args: { onShowWindows: undefined } };
