import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeClassProgress, makeStudent, ownClassProgress, sessionContext } from "@/mocks/fixtures";
import { classProgressHandlers, errorHandlers, handlers } from "@/mocks/handlers";

import { ClassProgressReports } from "./ClassProgressReports";

/** The Class progress reports: an account as a class, one row per student, and a student's progress. */
const meta = {
  title: "Account Reports/Class progress",
  component: ClassProgressReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof ClassProgressReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view of a class, whose account has accounts under it. */
export const Default: Story = {};

/** One student's progress. */
export const Student: Story = {
  args: { choice: "class-1-student-7", onChoose: () => undefined },
};

/** A student, who sees only themselves. */
export const Yourself: Story = {
  parameters: { msw: { handlers: classProgressHandlers(ownClassProgress) } },
};

/** The journal isn't written: a student of whom nothing is known isn't reported as not started. */
export const JournalOff: Story = {
  parameters: {
    msw: {
      handlers: classProgressHandlers(
        makeClassProgress({
          journalEnabled: false,
          students: [makeStudent({ status: "unknown" }), makeClassProgress().students[1]],
          totals: { ...makeClassProgress().totals, notStarted: 0, unknown: 1 },
        }),
      ),
    },
  },
};

/** The account isn't one that the user may see. */
export const NotFound: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
