/** Sizes, days and lifecycles, in the language of the page. */
import { currentLanguage, gettext, interpolate, ngettext } from "@smarter/common";

import type { StoredData } from "./Types";

export { formatBytes } from "@smarter/common";

/**
 * A day, without a time.
 *
 * @param day - The day, e.g. "2027-06-30".
 * @returns The day as the reader writes it. It is the same day in every time zone.
 */
export function formatDay(day: string): string {
  // a date without a time is read as midnight in London, which is still the day before in America.
  const midnightHere = new Date(`${day}T00:00:00`);
  return midnightHere.toLocaleDateString(currentLanguage(), { dateStyle: "medium" });
}

/**
 * What the manifest decided about the end of the data.
 *
 * @param stored - The Database or FileStore.
 * @returns The sentence.
 */
export function lifecycleText({ lifecycle, unusedDays }: StoredData): string {
  if (lifecycle === "forever") return gettext("Never");
  if (lifecycle === "date") return gettext("On a date");
  const days = unusedDays ?? 0;
  return interpolate(ngettext("After %(days)s day without use", "After %(days)s days without use", days), { days });
}
