import type { Meta, StoryObj } from "@storybook/react-vite";

import { GuardrailReports } from "@/GuardrailReports";
import { emptySummary, events, sessionContext } from "@/mocks/fixtures";
import { detailHandlers, errorHandlers, eventsHandlers, handlers, summaryHandlers } from "@/mocks/handlers";

/** The Guardrails reports: the summary, a guardrail's detail, and the events, with their review. */
const meta = {
  title: "Guardrail Reports/Guardrail Reports",
  component: GuardrailReports,
  args: { sessionContext },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof GuardrailReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's summary. A name opens the guardrail's detail. */
export const Summary: Story = {};

/** The summary of a user who has no guardrails. */
export const Empty: Story = {
  parameters: { msw: { handlers: summaryHandlers(emptySummary) } },
};

/** A guardrail's detail, with its events. */
export const Detail: Story = {
  args: { choice: "1", onChoose: () => undefined },
};

/** The events that await review, which an administrator may mark as reviewed. */
export const AwaitingReview: Story = {
  args: { choice: "awaiting", onChoose: () => undefined },
};

/** The events, as the owner of an LLMClient sees them: they may not review them. */
export const EventsOfAnOwner: Story = {
  args: { choice: "events", onChoose: () => undefined },
  parameters: {
    msw: {
      handlers: [
        ...summaryHandlers(),
        ...detailHandlers(),
        ...eventsHandlers(
          events.map((event) => ({ ...event, canReview: false })),
          { scope: "own" },
        ),
      ],
    },
  },
};

/** The api fails. */
export const ApiError: Story = {
  parameters: { msw: { handlers: errorHandlers } },
};
