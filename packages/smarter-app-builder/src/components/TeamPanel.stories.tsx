import type { Meta, StoryObj } from "@storybook/react-vite";

import type { AppTeamStep } from "../contract.gen";
import { sessionContext, team } from "../mocks/fixtures";
import "../styles.css";
import { TeamPanel } from "./TeamPanel";

const meta = {
  title: "App Builder/TeamPanel",
  component: TeamPanel,
  args: { sessionContext, projectId: "rMTAwx", team, isReporting: false },
  decorators: [
    (Story) => (
      <div className="smarter-app-builder" data-bs-theme="dark" style={{ height: "auto", padding: 16, width: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TeamPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The plan, once every step is done. */
const doneSteps: AppTeamStep[] = team.steps.map((step) => ({ ...step, status: "succeeded" }));

export const AtWork: Story = {};

export const Planning: Story = { args: { team: { ...team, steps: [] } } };

export const Finished: Story = {
  args: { team: { ...team, id: 8, status: "succeeded", steps: doneSteps }, isReporting: true },
};

export const Failed: Story = {
  args: { team: { ...team, id: 9, status: "failed", error: "The run stopped unexpectedly." } },
};
