/** The person's likes and dislikes of the LLM's messages. See components/MessageFeedback. */
import { useState } from "react";

import { loggerPrefix } from "@/const";
import { sendFeedback } from "@/lib/api";
import { UserChangedError } from "@/lib/userToken";
import type { ChatConfig, FeedbackVote } from "@/types";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";

export function useFeedback({ apiUrl, config, cookies, context, sessionUser }: Configuration) {
  // the votes, by the messages' ids.
  const [votes, setVotes] = useState<Record<string, FeedbackVote | null>>({});
  // the message whose vote is being saved, and the one whose vote couldn't be.
  const [savingVote, setSavingVote] = useState<string | null>(null);
  const [failedVote, setFailedVote] = useState<string | null>(null);

  /** Displays a session's votes, as its configuration has them. */
  const restore = (newConfig: ChatConfig) => {
    const saved = newConfig.history?.feedback ?? [];
    setVotes(Object.fromEntries(saved.map(({ smarter_feedback: vote }) => [vote.smarter_message_id, vote.vote])));
    setFailedVote(null);
  };

  /**
   * Saves the person's vote on one of the LLM's messages, or withdraws it. One that can't be saved is undone.
   * If the page's user has changed, the message isn't theirs, and onUserChanged is called instead.
   */
  async function saveVote(messageId: string, vote: FeedbackVote | null, onUserChanged: () => Promise<void>) {
    if (!config || savingVote) return;
    const previousVote = votes[messageId] ?? null;
    setVotes((previous) => ({ ...previous, [messageId]: vote }));
    setSavingVote(messageId);
    setFailedVote(null);
    try {
      await sendFeedback(apiUrl, cookies, context, config, messageId, vote, sessionUser());
    } catch (error) {
      if (error instanceof UserChangedError) {
        await onUserChanged();
        return;
      }
      console.error(`${loggerPrefix} Feedback failed:`, error);
      setVotes((previous) => ({ ...previous, [messageId]: previousVote }));
      setFailedVote(messageId);
    } finally {
      setSavingVote(null);
    }
  }

  return { votes, savingVote, failedVote, restore, saveVote };
}

export type Feedback = ReturnType<typeof useFeedback>;
