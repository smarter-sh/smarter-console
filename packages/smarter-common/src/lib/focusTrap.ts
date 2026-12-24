/** Keeping the keyboard's focus inside an open modal dialog. */
import type { KeyboardEvent } from "react";

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])";

/**
 * Handles Tab and Shift+Tab in a dialog: past its last control, the focus goes on to its first, and the other way around.
 *
 * :param event: The key press. Another key is ignored.
 * :param dialog: The dialog's element.
 */
export function keepFocusInside(event: KeyboardEvent, dialog: HTMLElement | null): void {
  if (event.key !== "Tab") return;
  const focusable = Array.from(dialog?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
  const first = focusable.at(0);
  const last = focusable.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus();
  }
}
