/**
 * The layout of the chat and the Console: the width of the chat, which the user changes by dragging the separator between
 * them, and whether the Console is visible. Whether its server logs' long lines wrap is @smarter/serverlogs' useLogWrap().
 * The browser remembers both. See @smarter/common's useSplitter().
 */
import { gettext, useSplitter, useStoredState } from "@smarter/common";
import type { RefObject } from "react";

/** The chat's width, as a percentage of the component's width. */
export const DEFAULT_CHAT_WIDTH = 33.33;
export const MIN_CHAT_WIDTH = 20;
export const MAX_CHAT_WIDTH = 80;

export const CHAT_WIDTH_STORAGE_KEY = "smarter-chat.chat-width";
export const CONSOLE_VISIBLE_STORAGE_KEY = "smarter-chat.console-visible";

function parseVisible(stored: string | null): boolean {
  return stored !== "false";
}

/** Whether the Console is visible. It is, until the user hides it. */
export function useConsoleVisible() {
  return useStoredState(CONSOLE_VISIBLE_STORAGE_KEY, parseVisible, String);
}

/** The chat's width, and the props of the separator that resizes it. */
export function useChatWidth(containerRef: RefObject<HTMLElement | null>) {
  const { width, separatorProps } = useSplitter(containerRef, {
    storageKey: CHAT_WIDTH_STORAGE_KEY,
    label: gettext("Resize the chat and the Console"),
    defaultWidth: DEFAULT_CHAT_WIDTH,
    minimumWidth: MIN_CHAT_WIDTH,
    maximumWidth: MAX_CHAT_WIDTH,
  });
  return { chatWidth: width, separatorProps };
}
