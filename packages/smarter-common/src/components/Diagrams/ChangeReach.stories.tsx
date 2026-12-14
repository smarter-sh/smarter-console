import type { Meta, StoryObj } from "@storybook/react-vite";

import { diagramHandlers } from "../../mocks/diagrams";
import { sessionContext } from "../../mocks/example";
import { ChangeReachDiagram } from "./ChangeReach";

/** What a change to a resource reaches, step by step, in the Dependencies tab of its detail. */
const meta = {
  title: "Common/Diagrams/ChangeReach",
  component: ChangeReachDiagram,
  args: { sessionContext, recordLocator: "example-r1", onOpen: () => {} },
  parameters: { msw: { handlers: diagramHandlers() } },
} satisfies Meta<typeof ChangeReachDiagram>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
