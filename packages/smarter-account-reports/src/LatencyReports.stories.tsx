import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeCommandLatency, makeLatency, sessionContext } from "@/mocks/fixtures";
import { errorHandlers, handlers, latencyHandlers } from "@/mocks/handlers";

import { LatencyReports } from "./LatencyReports";

/** The Latency report: how long requests took, and the slowest of them. */
const meta = {
  title: "Account Reports/Latency",
  component: LatencyReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof LatencyReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view of the prompts. */
export const Default: Story = {};

/** The commands. */
export const Commands: Story = {
  parameters: { msw: { handlers: latencyHandlers(makeCommandLatency()) } },
};

/** No requests, while the journal is off. */
export const JournalOff: Story = {
  parameters: {
    msw: {
      handlers: latencyHandlers(
        makeLatency({
          scope: "own",
          journalEnabled: false,
          totals: { requests: 0, errors: 0, untimed: 0, medianMs: null, p95Ms: null, p99Ms: null },
          periods: [],
          resources: [],
          models: [],
          slowest: [],
        }),
      ),
    },
  },
};

/** The api fails. */
export const Failed: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
