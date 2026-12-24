import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import {
  connectedFolder,
  detail,
  newDetail,
  newProject,
  newProjectRow,
  project,
  sessionContext,
} from "@/mocks/fixtures";
import { errorHandlers, handlers } from "@/mocks/handlers";

import { AppBuilderProject } from "./Project";

/** One app: the conversation, beside what App Builder has written. */
const meta = {
  title: "App Builder/Project",
  component: AppBuilderProject,
  args: { sessionContext, projectId: project.id, onClose: fn(), onOpen: fn() },
  parameters: { msw: { handlers: handlers() } },
  decorators: [
    (Story) => (
      <div style={{ height: "90vh" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AppBuilderProject>;

export default meta;
type Story = StoryObj<typeof meta>;

/** After a few answers. */
export const Default: Story = {};

/** Before the first message. */
export const New: Story = {
  args: { projectId: newProject.id },
  parameters: { msw: { handlers: handlers([newProjectRow], newDetail) } },
};

/** With a folder on the person's computer. */
export const WithAFolder: Story = {
  parameters: { msw: { handlers: handlers([], { ...detail, folder: connectedFolder }) } },
};

/** For a person who may change the model that answers. */
export const MayChangeTheModel: Story = {
  parameters: {
    msw: {
      handlers: handlers([], {
        ...detail,
        chat: { ...detail.chat, llm: { ...detail.chat.llm, manifestUrl: "/workbench/llm-clients/rMTA/manifest/" } },
      }),
    },
  },
};

/** The app fails to load. */
export const Failed: Story = { parameters: { msw: { handlers: errorHandlers } } };
