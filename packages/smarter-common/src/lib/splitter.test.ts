import { act, renderHook } from "@testing-library/react";
import type { KeyboardEvent, PointerEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SPLITTER_KEYBOARD_STEP, useSplitter } from "./splitter";

const STORAGE_KEY = "test.width";
const DEFAULT_WIDTH = 40;
const MINIMUM_WIDTH = 20;
const MAXIMUM_WIDTH = 80;

/** A container, 1000px wide, from x = 100. */
function containerRef() {
  const element = document.createElement("div");
  element.getBoundingClientRect = () => ({ left: 100, width: 1000 }) as DOMRect;
  return { current: element };
}

function pointer(clientX: number) {
  const currentTarget = { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() };
  return { clientX, pointerId: 1, currentTarget, preventDefault: vi.fn() } as unknown as PointerEvent<HTMLElement>;
}

function key(name: string) {
  return { key: name, preventDefault: vi.fn() } as unknown as KeyboardEvent<HTMLElement>;
}

function useTestSplitter(ref: { current: HTMLElement | null }) {
  return useSplitter(ref, {
    storageKey: STORAGE_KEY,
    label: "Resize",
    defaultWidth: DEFAULT_WIDTH,
    minimumWidth: MINIMUM_WIDTH,
    maximumWidth: MAXIMUM_WIDTH,
  });
}

describe("useSplitter", () => {
  afterEach(() => vi.restoreAllMocks());

  it("starts at the default width, which the separator reports", () => {
    const { result } = renderHook(() => useTestSplitter(containerRef()));
    expect(result.current.width).toBe(DEFAULT_WIDTH);
    expect(result.current.separatorProps).toMatchObject({
      role: "separator",
      "aria-orientation": "vertical",
      "aria-label": "Resize",
      "aria-valuenow": DEFAULT_WIDTH,
      tabIndex: 0,
    });
  });

  it("resizes the panes while the separator is dragged, and remembers its width", () => {
    const { result } = renderHook(() => useTestSplitter(containerRef()));
    // a move without a drag does nothing.
    act(() => result.current.separatorProps.onPointerMove(pointer(700)));
    expect(result.current.width).toBe(DEFAULT_WIDTH);

    const down = pointer(433);
    act(() => result.current.separatorProps.onPointerDown(down));
    expect(down.currentTarget.setPointerCapture).toHaveBeenCalledWith(1);
    act(() => result.current.separatorProps.onPointerMove(pointer(600)));
    expect(result.current.width).toBe(50);
    act(() => result.current.separatorProps.onPointerMove(pointer(1100)));
    expect(result.current.width).toBe(MAXIMUM_WIDTH);
    act(() => result.current.separatorProps.onPointerUp(pointer(1100)));
    act(() => result.current.separatorProps.onPointerMove(pointer(300)));
    expect(result.current.width).toBe(MAXIMUM_WIDTH);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(String(MAXIMUM_WIDTH));
  });

  it("ignores a drag over a container without a width", () => {
    const ref = { current: null };
    const { result } = renderHook(() => useTestSplitter(ref));
    act(() => result.current.separatorProps.onPointerDown(pointer(0)));
    act(() => result.current.separatorProps.onPointerMove(pointer(500)));
    expect(result.current.width).toBe(DEFAULT_WIDTH);
  });

  it("resizes the panes with the keyboard, and restores its default width on double-click", () => {
    const { result } = renderHook(() => useTestSplitter(containerRef()));
    act(() => result.current.separatorProps.onKeyDown(key("ArrowRight")));
    expect(result.current.width).toBe(DEFAULT_WIDTH + SPLITTER_KEYBOARD_STEP);
    act(() => result.current.separatorProps.onKeyDown(key("ArrowLeft")));
    act(() => result.current.separatorProps.onKeyDown(key("ArrowLeft")));
    expect(result.current.width).toBeCloseTo(DEFAULT_WIDTH - SPLITTER_KEYBOARD_STEP);
    act(() => result.current.separatorProps.onKeyDown(key("Home")));
    expect(result.current.width).toBe(MINIMUM_WIDTH);
    act(() => result.current.separatorProps.onKeyDown(key("End")));
    expect(result.current.width).toBe(MAXIMUM_WIDTH);
    const other = key("a");
    act(() => result.current.separatorProps.onKeyDown(other));
    expect(other.preventDefault).not.toHaveBeenCalled();
    act(() => result.current.separatorProps.onDoubleClick());
    expect(result.current.width).toBe(DEFAULT_WIDTH);
  });

  it("starts at the remembered width, and ignores a bad one", () => {
    window.localStorage.setItem(STORAGE_KEY, "55");
    expect(renderHook(() => useTestSplitter(containerRef())).result.current.width).toBe(55);
    window.localStorage.setItem(STORAGE_KEY, "wide");
    expect(renderHook(() => useTestSplitter(containerRef())).result.current.width).toBe(DEFAULT_WIDTH);
  });

  it("works without localStorage, e.g. in a private window", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const { result } = renderHook(() => useTestSplitter(containerRef()));
    expect(result.current.width).toBe(DEFAULT_WIDTH);
    act(() => result.current.separatorProps.onKeyDown(key("End")));
    expect(result.current.width).toBe(MAXIMUM_WIDTH);
  });
});
