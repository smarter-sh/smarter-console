import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import ContentChoice from "@/components/ContentChoice/Component";
import { pairQuestion, topicsQuestion } from "@/mocks/fixtures";

/** A question that the LLM asks, with options to pick from. */
const meta = {
  title: "Smarter Chat/ContentChoice",
  component: ContentChoice,
  args: { choice: pairQuestion, feedback: { buttons: true, swipe: false }, onAnswer: fn() },
} satisfies Meta<typeof ContentChoice>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two things to compare, side by side. */
export const Pair: Story = {};

/** One above the other, as on a phone. */
export const NarrowPair: Story = {
  decorators: [
    (PairStory) => (
      <div style={{ width: 320 }}>
        <PairStory />
      </div>
    ),
  ],
};

export const AnsweredPair: Story = {
  args: {
    choice: {
      ...pairQuestion,
      status: "answered",
      answer: { smarter_message_id: pairQuestion.smarter_message_id, picks: [2], other: "" },
    },
  },
};

/** Up to two options, one of them possibly an answer of the person's own. */
export const MultipleChoice: Story = { args: { choice: topicsQuestion } };

export const SingleChoice: Story = { args: { choice: { ...topicsQuestion, max_picks: 1, allow_other: false } } };

export const Skipped: Story = { args: { choice: { ...topicsQuestion, status: "skipped" } } };
