/**
 * Two panes side by side, and the separator between them that the user drags to resize them, e.g. the workbench's chat and
 * Console. The browser remembers their widths in its localStorage, which may be unavailable, e.g. in a private window, so
 * there is always a default.
 */
import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  type SetStateAction,
} from "react";

/** The change in the first pane's width, in percent, for each arrow key press on the separator. */
export const SPLITTER_KEYBOARD_STEP = 5;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // not remembered, e.g. in a private window.
  }
}

/** A state that the browser remembers. */
export function useStoredState<T>(key: string, parse: (stored: string | null) => T, serialize: (value: T) => string) {
  const [value, setValue] = useState<T>(() => parse(readStorage(key)));
  const setStoredValue = useCallback(
    (action: SetStateAction<T>) => {
      setValue((previous) => {
        const next = typeof action === "function" ? (action as (previous: T) => T)(previous) : action;
        writeStorage(key, serialize(next));
        return next;
      });
    },
    [key, serialize],
  );
  return [value, setStoredValue] as const;
}

export interface SplitterOptions {
  /** The key under which the browser remembers the width. */
  storageKey: string;
  /** What the separator does, for screen readers, e.g. "Resize the chat and the Console". */
  label: string;
  /** The first pane's width, as a percentage of the container's. */
  defaultWidth: number;
  minimumWidth: number;
  maximumWidth: number;
}

/**
 * The first pane's width, in percent of the container's, and the props of the separator after it. The separator is a
 * focusable "separator", whose value is that width: drag it, or use the arrow, Home and End keys. Double-click it to
 * restore the default width.
 */
export function useSplitter(containerRef: RefObject<HTMLElement | null>, options: SplitterOptions) {
  const { storageKey, label, defaultWidth, minimumWidth, maximumWidth } = options;
  const clamp = (width: number) => Math.min(maximumWidth, Math.max(minimumWidth, width));
  const parse = (stored: string | null) => {
    const width = Number(stored);
    return stored && Number.isFinite(width) ? clamp(width) : defaultWidth;
  };
  const [width, setWidth] = useStoredState(storageKey, parse, String);
  const dragging = useRef(false);

  const widthAt = (clientX: number): number | null => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return null;
    return clamp(((clientX - rect.left) / rect.width) * 100);
  };

  const separatorProps = {
    role: "separator",
    tabIndex: 0,
    "aria-orientation": "vertical" as const,
    "aria-label": label,
    "aria-valuenow": Math.round(width),
    "aria-valuemin": minimumWidth,
    "aria-valuemax": maximumWidth,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      dragging.current = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!dragging.current) return;
      const next = widthAt(event.clientX);
      if (next !== null) setWidth(next);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      dragging.current = false;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    },
    onDoubleClick: () => setWidth(defaultWidth),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const keys: Record<string, (current: number) => number> = {
        ArrowLeft: (current) => current - SPLITTER_KEYBOARD_STEP,
        ArrowRight: (current) => current + SPLITTER_KEYBOARD_STEP,
        Home: () => minimumWidth,
        End: () => maximumWidth,
      };
      const change = keys[event.key];
      if (!change) return;
      event.preventDefault();
      setWidth((current) => clamp(change(current)));
    },
  };

  return { width, separatorProps };
}
