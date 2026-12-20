import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import MessageFeedback from "@/components/MessageFeedback/Component";

/** A person's like or dislike of one of the LLM's messages, beneath it. */
const meta = {
  title: "Smarter Chat/MessageFeedback",
  component: MessageFeedback,
  args: { settings: { buttons: true, swipe: false }, vote: null, onVote: fn() },
} satisfies Meta<typeof MessageFeedback>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoVote: Story = {};

export const Liked: Story = { args: { vote: "like" } };

export const Disliked: Story = { args: { vote: "dislike" } };

export const NotSaved: Story = { args: { failed: true } };
