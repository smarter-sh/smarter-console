import type { Meta, StoryObj } from "@storybook/react-vite";

import { ExperimentReport } from "@/components/ExperimentReport";
import {
  LLMCLIENT_ID,
  makeEmptyReport,
  makeSideBySideReport,
  makeUndecidedReport,
  sessionContext,
} from "@/mocks/fixtures";
import { experimentReportHandlers, failingHandlers } from "@/mocks/handlers";

/** An LLMClient's A/B test tab: how each variant compares with the control, the winner, and how to promote it. */
const meta = {
  title: "Experiment Reports/Experiment Report",
  component: ExperimentReport,
  args: { sessionContext, llmclientId: LLMCLIENT_ID },
  parameters: { msw: { handlers: experimentReportHandlers() } },
} satisfies Meta<typeof ExperimentReport>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A split test that a variant won: its like rate is significantly higher, and the report shows how to promote it. */
export const SplitWinner: Story = {};

/** A side-by-side test that the LLMClient no longer runs. */
export const SideBySide: Story = {
  parameters: { msw: { handlers: experimentReportHandlers(makeSideBySideReport()) } },
};

/** A split test that has too few votes for a verdict. */
export const Undecided: Story = {
  parameters: { msw: { handlers: experimentReportHandlers(makeUndecidedReport()) } },
};

/** An LLMClient that never ran an A/B test. */
export const NoExperiment: Story = {
  parameters: { msw: { handlers: experimentReportHandlers(makeEmptyReport()) } },
};

/** A report that the backend refuses. */
export const NotFound: Story = {
  parameters: { msw: { handlers: failingHandlers } },
};
