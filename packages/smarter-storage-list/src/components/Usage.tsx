/** How full a Database or a FileStore is: a bar, and the sizes in words. */
import { gettext, interpolate } from "@smarter/common";

import { formatBytes } from "../lib/format";
import type { StoredData } from "../lib/Types";

/** From how full, in percent, the bar warns: the backend emails the owner then too. */
const WARNING_PERCENT = 80;

export function Usage({ stored: { sizeBytes, limitBytes, percentUsed } }: { stored: StoredData }) {
  const percent = Math.min(percentUsed, 100);
  let color = "bg-success";
  if (percentUsed >= WARNING_PERCENT) color = "bg-warning";
  if (percentUsed >= 100) color = "bg-danger";
  const words = interpolate(gettext("%(size)s of %(limit)s"), {
    size: formatBytes(sizeBytes),
    limit: formatBytes(limitBytes),
  });
  return (
    <div style={{ minWidth: "8rem" }}>
      <div
        className="progress h-6px"
        role="progressbar"
        aria-label={gettext("Space used")}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={words}
      >
        <div className={`progress-bar ${color}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="fs-7 text-gray-600">{words}</span>
    </div>
  );
}
