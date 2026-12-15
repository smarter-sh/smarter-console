/** How the dashboard's community widgets show a date on a calendar tile, and whether it is recent. */

/** The month and the day of a date, in the browser's time zone and language, e.g. { month: "Dec", day: "15" }. */
export function dateTileParts(when: string): { month: string; day: string } {
  const parsed = new Date(when);
  if (Number.isNaN(parsed.getTime())) return { month: "", day: "" };
  return {
    month: parsed.toLocaleDateString(undefined, { month: "short" }),
    day: parsed.toLocaleDateString(undefined, { day: "numeric" }),
  };
}

/** Whether a date is less than this many days ago. */
export function isRecent(when: string, days: number, now: Date = new Date()): boolean {
  const parsed = new Date(when);
  if (Number.isNaN(parsed.getTime())) return false;
  const age = now.getTime() - parsed.getTime();
  return age >= 0 && age < days * 24 * 60 * 60 * 1000;
}
