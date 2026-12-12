import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeLLMHostsReport, sessionContext } from "@/mocks/fixtures";
import { reportErrorHandlers, reportHandlers } from "@/mocks/handlers";

import { LLMHostReports } from "./LLMHostReports";

/** The LLMHosts report: what is running, what it did over a range, and what its nodes cost. */
const meta = {
  title: "LLM Host List/Reports",
  component: LLMHostReports,
  args: { sessionContext },
  parameters: { msw: { handlers: reportHandlers() } },
} satisfies Meta<typeof LLMHostReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view, with an LLMHost in error. */
export const Default: Story = {};

/** A user without LLMHosts. */
export const Empty: Story = {
  parameters: {
    msw: {
      handlers: reportHandlers(
        makeLLMHostsReport({
          scope: "own",
          llmhosts: [],
          computes: [],
          events: [],
          eventCount: 0,
          periods: [],
          totals: {
            llmhosts: 0,
            deployed: 0,
            active: 0,
            inError: 0,
            gpus: 0,
            costPerHour: 0,
            launches: 0,
            errors: 0,
            computeCost: 0,
          },
        }),
      ),
    },
  },
};

/** The api refuses the range. */
export const Refused: Story = {
  parameters: { msw: { handlers: reportErrorHandlers } },
};
