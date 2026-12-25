import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";

import { emptyArchitecture, project, sessionContext } from "@/mocks/fixtures";
import { DETAIL_URL, handlers } from "@/mocks/handlers";

import { ArchitectureView } from "./ArchitectureView";

/** What the app is built from, with what the platform has of it. */
const meta = {
  title: "App Builder/Architecture",
  component: ArchitectureView,
  args: { sessionContext, projectId: project.id, updatedAt: project.updatedAt },
  parameters: { msw: { handlers: handlers() } },
  decorators: [
    (Story) => (
      <div className="smarter-app-builder" data-bs-theme="dark" style={{ padding: 20 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ArchitectureView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Before there are manifests. */
export const Empty: Story = {
  parameters: {
    msw: { handlers: [http.post(`${DETAIL_URL}architecture/`, () => HttpResponse.json(emptyArchitecture))] },
  },
};
