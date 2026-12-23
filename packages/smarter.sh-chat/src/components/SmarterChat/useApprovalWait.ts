/**
 * A tool call that waits for one of the LLMClient's approvers. The approver decides it in the web console, or the person
 * cancels it, and a worker on the platform then finishes the prompt, so no response of the chat's own carries the
 * answer. From the moment the call waits until the worker's messages arrive, the chat reloads its configuration every
 * APPROVAL_POLL_MS, and displays the thread again once the call no longer waits and the worker's messages are in the
 * session's history.
 */
import { useEffect, useRef, useState } from "react";

import { loggerPrefix } from "@/const";
import type { ChatConfig } from "@/types";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import type { Thread } from "@/components/SmarterChat/useThread";

/** How often the chat asks whether the call that waits was decided. */
export const APPROVAL_POLL_MS = 10_000;

/**
 * How many times the chat asks for the worker's messages once the call no longer waits. A prompt that failed to finish
 * adds none, so the chat then displays the thread as it is.
 */
export const APPROVAL_FINISH_POLLS = 6;

/** The call that the chat follows, and the length of the session's history while it waited, once known. */
interface FollowedCall {
  toolCallId: string;
  waitingLength: number | null;
}

/** The number of messages in the session's history. */
function historyLength(config: ChatConfig): number {
  return config.history?.chat_history?.length ?? 0;
}

export function useApprovalWait(configuration: Configuration, thread: Thread) {
  const { config, refreshConfig, debug } = configuration;
  const { confirmation, isTyping, resume } = thread;
  const waitsForApprover = confirmation?.waitsFor === "approver";
  const waitingId = waitsForApprover ? confirmation.toolCallId : null;
  // the call that the chat follows, from when it waits until the worker's messages arrive, a cancel included.
  const [followed, setFollowed] = useState<FollowedCall | null>(null);
  if (waitingId && waitingId !== followed?.toolCallId) {
    // a chat that reloaded while the call waits knows the history's length already. After a prompt, the first poll
    // learns it.
    const loadedWaiting = config?.history?.approval?.toolCallId === waitingId;
    setFollowed({ toolCallId: waitingId, waitingLength: loadedWaiting ? historyLength(config) : null });
  }
  // the latest of these, without restarting the polling when they change.
  const latest = useRef({ refreshConfig, debug, resume, followed });
  useEffect(() => {
    latest.current = { refreshConfig, debug, resume, followed };
  });
  const followedId = followed?.toolCallId ?? null;

  useEffect(() => {
    // a prompt that runs, e.g. the cancel, answers for itself.
    if (!followedId || isTyping) return undefined;
    let stopped = false;
    // the polls since the call stopped waiting.
    let finishPolls = 0;
    const poll = async () => {
      try {
        const newConfig = await latest.current.refreshConfig();
        if (stopped) return;
        const length = historyLength(newConfig);
        if (newConfig.history?.approval?.toolCallId === followedId) {
          setFollowed({ toolCallId: followedId, waitingLength: length });
          return;
        }
        finishPolls += 1;
        const known = latest.current.followed?.waitingLength ?? null;
        const finished = known !== null && length > known;
        if (!finished && finishPolls < APPROVAL_FINISH_POLLS) return;
        latest.current.debug("tool call approval decided", followedId);
        setFollowed(null);
        latest.current.resume(newConfig);
      } catch (error) {
        console.error(`${loggerPrefix} Failed to refresh:`, error);
      }
    };
    // the first poll, at once, learns the history's length while the call still waits.
    void poll();
    const timer = setInterval(() => void poll(), APPROVAL_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [followedId, isTyping]);

  return { waitsForApprover: waitsForApprover && !isTyping };
}
