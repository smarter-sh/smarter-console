/**
 * A person's like or dislike of one of the LLM's messages, beneath it: the LLMClient's manifest turns on its buttons
 * and its swipes, in spec.config.feedback.
 *
 * - Buttons: pressing the pressed button again withdraws the vote.
 * - Swipes: dragging the message to the right likes it, and to the left dislikes it. See lib/swipe.ts. The buttons
 *   appear once the message has a vote, to show it, and to change or withdraw it. A device whose main pointer is a
 *   mouse always has them.
 */
import { useEffect, useRef, useState } from "react";

import { gettext } from "@/lib/i18n";
import { hasFinePointer, listenForSwipes } from "@/lib/swipe";
import type { FeedbackSettings, FeedbackVote } from "@/types";
import { DislikeIcon, LikeIcon } from "@/components/SmarterChat/icons";
import "@/components/MessageFeedback/styles.css";

interface MessageFeedbackProps {
  settings: FeedbackSettings;
  /** The person's vote, or null if they haven't voted. */
  vote: FeedbackVote | null;
  /** Called with the new vote, or null to withdraw it. */
  onVote: (vote: FeedbackVote | null) => void;
  /** true while a vote is being saved. */
  disabled?: boolean;
  /** true if the last vote couldn't be saved. */
  failed?: boolean;
}

function MessageFeedback({ settings, vote, onVote, disabled = false, failed = false }: MessageFeedbackProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isMouse] = useState(hasFinePointer);
  const hasButtons = settings.buttons || isMouse || vote !== null;

  const isSwiped = !!settings.swipe && !disabled;
  useEffect(() => {
    const message = ref.current?.closest<HTMLElement>(".cs-message");
    if (!message || !isSwiped) return undefined;
    return listenForSwipes(message, (direction) => {
      const swiped = direction === "right" ? "like" : "dislike";
      if (swiped !== vote) onVote(swiped);
    });
  }, [isSwiped, vote, onVote]);

  const button = (choice: FeedbackVote, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      className={`smarter-chat-feedback-button smarter-chat-feedback-${choice}`}
      aria-label={label}
      aria-pressed={vote === choice}
      title={label}
      disabled={disabled}
      onClick={() => onVote(vote === choice ? null : choice)}
    >
      {icon}
    </button>
  );

  return (
    <div ref={ref} className="smarter-chat-feedback">
      {hasButtons && (
        <div role="group" aria-label={gettext("Feedback")} className="smarter-chat-feedback-buttons">
          {button("like", gettext("I like this answer"), <LikeIcon filled={vote === "like"} />)}
          {button("dislike", gettext("I don't like this answer"), <DislikeIcon filled={vote === "dislike"} />)}
        </div>
      )}
      {failed && (
        <span role="alert" className="smarter-chat-feedback-error">
          {gettext("Your feedback wasn't saved. Please try again.")}
        </span>
      )}
    </div>
  );
}

export default MessageFeedback;
