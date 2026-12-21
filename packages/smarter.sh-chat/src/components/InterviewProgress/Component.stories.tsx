import type { Meta, StoryObj } from "@storybook/react-vite";

import InterviewProgress from "@/components/InterviewProgress/Component";
import { orderProgress, quizProgress } from "@/mocks/fixtures";

/** How far the person is through the LLMClient's Interview, beneath the chat's header. */
const meta = {
  title: "Smarter Chat/InterviewProgress",
  component: InterviewProgress,
  args: { progress: { ...quizProgress, deadline: null } },
} satisfies Meta<typeof InterviewProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A quiz, one of whose three steps is answered. */
export const InProgress: Story = {};

/** A quiz that the person passed. */
export const Passed: Story = {
  args: { progress: { ...quizProgress, status: "finished", answered: 3, score: 3, max_score: 4, passed: true } },
};

/** A quiz whose time ran out. */
export const TimedOut: Story = { args: { progress: { ...quizProgress, status: "timed_out" } } };

/** A survey that the person finished. */
export const SurveyFinished: Story = {
  args: { progress: { ...quizProgress, mode: "survey", status: "finished", answered: 3, deadline: null } },
};

/** An order at its cart step, whose cart the LLM filled from the Catalog: its summary opens to its lines. */
export const OrderWithCart: Story = { args: { progress: orderProgress } };
