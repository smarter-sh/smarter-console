/** The chat's session: starting one, restoring it when the page opens, and leaving it for a new one. */
import { useEffect, useState } from "react";

import { loggerPrefix } from "@/const";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import type { Feedback } from "@/components/SmarterChat/useFeedback";
import { errorText, type Thread } from "@/components/SmarterChat/useThread";

interface ChatSessionOptions {
  configuration: Configuration;
  thread: Thread;
  feedback: Feedback;
  /** Called when the person starts a new chat. */
  onNewChat?: () => void;
}

export function useChatSession({ configuration, thread, feedback, onNewChat }: ChatSessionOptions) {
  const { apiUrl, debug, refreshConfig, endSession } = configuration;
  const [configError, setConfigError] = useState<string | null>(null);

  /** Starts, or restores, the chat session. Resolves to its configuration and thread, or null if it failed. */
  const startChat = async (newSession = false) => {
    try {
      setConfigError(null);
      const config = await refreshConfig(newSession);
      const messages = thread.restore(config);
      feedback.restore(config);
      debug("chat started", config);
      return { config, messages };
    } catch (error) {
      console.error(`${loggerPrefix} Failed to fetch the configuration:`, error);
      setConfigError(errorText(error));
      return null;
    }
  };

  useEffect(() => {
    // the first render. startChat() sets state only once the configuration arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void startChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl]);

  /** Leaves the session for a new one. */
  const startNewChat = () => {
    endSession();
    onNewChat?.();
    void startChat(true);
  };

  return { configError, startChat, startNewChat };
}

export type ChatSession = ReturnType<typeof useChatSession>;
