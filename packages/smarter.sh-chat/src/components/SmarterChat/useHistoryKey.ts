/**
 * Messages that no prompt of the chat's own brought: the platform wrote in the session by itself, e.g. an assistant that
 * reports what its background work did. The page learns of them, and changes historyKey. The chat then reads the session's
 * history again and displays it, once no prompt of its own runs, and leaves what the person is typing as it is.
 */
import { useEffect, useRef } from "react";

import { loggerPrefix } from "@/const";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import type { Thread } from "@/components/SmarterChat/useThread";

export function useHistoryKey(configuration: Configuration, thread: Thread, historyKey?: number | string) {
  const { config, refreshConfig } = configuration;
  const { isTyping, resume } = thread;
  const shownKey = useRef(historyKey);
  // the latest of these, without reading the history again when they change.
  const latest = useRef({ refreshConfig, resume, isTyping });
  useEffect(() => {
    latest.current = { refreshConfig, resume, isTyping };
  });
  const isReady = !!config;

  useEffect(() => {
    if (!isReady || isTyping || historyKey === shownKey.current) return;
    const read = async () => {
      try {
        const newConfig = await latest.current.refreshConfig();
        // the person sent a message meanwhile: the history is read again once it is answered.
        if (latest.current.isTyping) return;
        shownKey.current = historyKey;
        latest.current.resume(newConfig);
      } catch (error) {
        console.error(`${loggerPrefix} Failed to refresh:`, error);
      }
    };
    void read();
  }, [historyKey, isReady, isTyping]);
}
