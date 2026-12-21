import type { Meta, StoryObj } from "@storybook/react-vite";

import { InterviewReport } from "@/components/InterviewReport";
import { INTERVIEW_ID, makeQuizReport, sessionContext } from "@/mocks/fixtures";
import { failingHandlers, interviewReportHandlers } from "@/mocks/handlers";

/** An Interview's report, in its Reports tab: what its runs add up to, its answers, and its runs. */
const meta = {
  title: "Interview Reports/Interview Report",
  component: InterviewReport,
  args: { sessionContext, interviewId: INTERVIEW_ID },
  parameters: { msw: { handlers: interviewReportHandlers() } },
} satisfies Meta<typeof InterviewReport>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An order's report: its orders and their total, the items ordered, and each step's answers. */
export const Order: Story = {};

/** A quiz's report: its average score, and how many passed and failed. */
export const Quiz: Story = {
  parameters: { msw: { handlers: interviewReportHandlers(makeQuizReport()) } },
};

/** A report that the backend refuses. */
export const NotFound: Story = {
  parameters: { msw: { handlers: failingHandlers } },
};
