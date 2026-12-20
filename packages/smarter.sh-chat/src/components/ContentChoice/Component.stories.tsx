import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import ContentChoice from "@/components/ContentChoice/Component";
import { loopStep, orderStep, pairQuestion, ratingStep, topicsQuestion, welcomeStep } from "@/mocks/fixtures";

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

/** A step of an Interview that rates something, from 1 to 5. */
export const Rating: Story = { args: { choice: ratingStep } };

/** A step of an Interview that the person answers in the message box. Its message says the question. */
export const Text: Story = { args: { choice: loopStep, hideQuestion: true } };

/** A step of an Interview that asks nothing: the person continues when they have read it. */
export const Content: Story = { args: { choice: welcomeStep, hideQuestion: true } };

/** A step of an order: items with prices, each with a stepper of its quantity, and the total. */
export const Order: Story = { args: { choice: orderStep, hideQuestion: true } };

export const AnsweredOrder: Story = {
  args: {
    choice: {
      ...orderStep,
      status: "answered",
      answer: { smarter_message_id: orderStep.smarter_message_id, picks: [1, 1, 3], other: "" },
    },
    hideQuestion: true,
  },
};
