/**
 * Formatting of a Proxy's history.
 */
import { gettext, interpolate } from "@smarter/common";

/** How long a request took, e.g. "850 ms" or "2.4 s". */
export function formatElapsed(milliseconds: number): string {
  if (milliseconds < 1000) return interpolate(gettext("%(ms)s ms"), { ms: milliseconds });
  const seconds = (milliseconds / 1000).toFixed(1);
  return interpolate(gettext("%(seconds)s s"), { seconds });
}
