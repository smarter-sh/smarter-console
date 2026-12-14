import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FILTER_DELAY_MS, useDebounced } from "./debounced";

describe("useDebounced", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("follows a value once it stops changing", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ value }) => useDebounced(value), { initialProps: { value: "" } });
    rerender({ value: "a" });
    act(() => vi.advanceTimersByTime(FILTER_DELAY_MS - 1));
    rerender({ value: "ac" });
    act(() => vi.advanceTimersByTime(FILTER_DELAY_MS - 1));
    expect(result.current).toBe("");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("ac");
  });
});
