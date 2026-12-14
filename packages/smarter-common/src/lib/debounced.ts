/**
 * A value that follows another after a pause, so that a box which suggests what the user is typing, e.g. a company
 * name, asks the backend once, after the last keystroke, not once per keystroke.
 */
import { useEffect, useState } from "react";

/** How long a box waits after a keystroke before it asks for suggestions, in ms. */
export const FILTER_DELAY_MS = 300;

/**
 * Follows a value, FILTER_DELAY_MS after it last changed.
 *
 * @param value - The value, e.g. the text in a box.
 * @param delay - The pause, in ms.
 * @returns The value as it was before the latest pause began, or the value itself once the pause is over.
 */
export function useDebounced<T>(value: T, delay: number = FILTER_DELAY_MS): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
