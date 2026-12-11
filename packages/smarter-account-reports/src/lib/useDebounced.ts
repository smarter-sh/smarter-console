/**
 * A value that follows another after a pause: the Account filter's text, so that typing a company name asks the
 * backend once, after the last keystroke, not once per keystroke.
 */
import { useEffect, useState } from "react";

import { FILTER_DELAY_MS } from "./api";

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
