import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  CHAT_WIDTH_STORAGE_KEY,
  CONSOLE_VISIBLE_STORAGE_KEY,
  DEFAULT_CHAT_WIDTH,
  useChatWidth,
  useConsoleVisible,
} from "./layout";

describe("useChatWidth", () => {
  it("starts at the default width, or at the one that the browser remembers", () => {
    const ref = { current: null };
    expect(renderHook(() => useChatWidth(ref)).result.current.chatWidth).toBe(DEFAULT_CHAT_WIDTH);
    window.localStorage.setItem(CHAT_WIDTH_STORAGE_KEY, "55");
    const { chatWidth, separatorProps } = renderHook(() => useChatWidth(ref)).result.current;
    expect(chatWidth).toBe(55);
    expect(separatorProps["aria-label"]).toBe("Resize the chat and the Console");
  });
});

describe("useConsoleVisible", () => {
  it("is visible until hidden, and remembers it", () => {
    const { result } = renderHook(() => useConsoleVisible());
    expect(result.current[0]).toBe(true);
    act(() => result.current[1](false));
    expect(result.current[0]).toBe(false);
    expect(window.localStorage.getItem(CONSOLE_VISIBLE_STORAGE_KEY)).toBe("false");
    expect(renderHook(() => useConsoleVisible()).result.current[0]).toBe(false);
  });
});
