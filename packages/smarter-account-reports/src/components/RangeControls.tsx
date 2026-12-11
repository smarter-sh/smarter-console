/**
 * RangeControls React Component
 *
 * The From and To of a detail's range, which aren't printed. Empty means the default: the last 12 months, to today.
 * A user's detail and an account's detail share it.
 *
 * Props:
 * - range (UserDetailQuery): The range, start and end as YYYY-MM-DD, or null.
 * - onChange ((range: UserDetailQuery) => void): Changes the range.
 */
import { gettext } from "@smarter/common";
import { NO_PRINT_CLASS } from "@smarter/common/reports";
import { useId } from "react";

import type { UserDetailQuery } from "../contract.gen";

export interface RangeControlsProps {
  range: UserDetailQuery;
  onChange: (range: UserDetailQuery) => void;
}

export function RangeControls({ range, onChange }: RangeControlsProps) {
  const fromId = useId();
  const toId = useId();
  return (
    <div className={`row g-4 mb-4 ${NO_PRINT_CLASS}`}>
      <div className="col-sm-4 col-lg-3">
        <label className="form-label" htmlFor={fromId}>
          {gettext("From")}
        </label>
        <input
          id={fromId}
          type="date"
          className="form-control form-control-sm"
          value={range.start ?? ""}
          onChange={(event) => onChange({ ...range, start: event.target.value || null })}
        />
      </div>
      <div className="col-sm-4 col-lg-3">
        <label className="form-label" htmlFor={toId}>
          {gettext("To")}
        </label>
        <input
          id={toId}
          type="date"
          className="form-control form-control-sm"
          value={range.end ?? ""}
          onChange={(event) => onChange({ ...range, end: event.target.value || null })}
        />
      </div>
    </div>
  );
}
