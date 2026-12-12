/**
 * A report's icon, on a tile in its section's color, for its card in the gallery and its header. It is decoration: the
 * report's name is beside it.
 */
import type { SubjectGroup } from "@/lib/reports";

export function ReportIcon({ icon, color }: { icon: string; color: SubjectGroup["color"] }) {
  return (
    <span className={`report-gallery-icon bg-${color} bg-opacity-10`} aria-hidden="true">
      <i className={`ki-outline ${icon} fs-2 text-${color}`} />
    </span>
  );
}
