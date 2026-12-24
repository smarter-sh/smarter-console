import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { newProjectRow, projectRow, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, handlers } from "@/mocks/handlers";

import { AppBuilderProjects } from "./Projects";

/** App Builder's first page: the user's apps. */
const meta = {
  title: "App Builder/Projects",
  component: AppBuilderProjects,
  args: { sessionContext, onOpen: fn() },
  parameters: { msw: { handlers: handlers([newProjectRow, projectRow]) } },
} satisfies Meta<typeof AppBuilderProjects>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One app that was just created, and one that App Builder has named. */
export const Default: Story = {};

/** The first visit. */
export const Empty: Story = { parameters: { msw: { handlers: handlers([]) } } };

/** The list fails to load. */
export const Failed: Story = { parameters: { msw: { handlers: errorHandlers } } };
