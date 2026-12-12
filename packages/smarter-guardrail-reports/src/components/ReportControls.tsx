/**
 * ReportControls React Component
 *
 * The range of a guardrail report, From and To, and, for a detail, its periods: days or weeks. Empty dates mean the
 * default, the last 30 days. They aren't printed.
 *
 * Props:
 * - query (GuardrailDetailQuery): The range, start and end as YYYY-MM-DD, or null, and the granularity.
 * - onChange ((query: GuardrailDetailQuery) => void): Changes them.
 * - earliest (string | undefined): The first day that a range may have: the backend deletes older events.
 * - hasGranularity (boolean, optional): Whether the report is by day or week.
 *
 * Usage:
 * <ReportControls query={query} onChange={setQuery} earliest={report?.earliest} />
 */
import { gettext, interpolate } from "@smarter/common";
import { NO_PRINT_CLASS } from "@smarter/common/reports";
import { useId } from "react";

import type { GuardrailDetailQuery } from "../contract.gen";

export interface ReportControlsProps {
  query: GuardrailDetailQuery;
  onChange: (query: GuardrailDetailQuery) => void;
  earliest: string | undefined;
  hasGranularity?: boolean;
}

export function ReportControls({ query, onChange, earliest, hasGranularity = false }: ReportControlsProps) {
  const fromId = useId();
  const toId = useId();
  const granularityId = useId();
  return (
    <div className={NO_PRINT_CLASS}>
      <div className="smarter-report-controls">
        <div className="smarter-report-control">
          <label htmlFor={fromId}>{gettext("From")}</label>
          <input
            id={fromId}
            type="date"
            className="form-control form-control-sm"
            min={earliest}
            value={query.start ?? ""}
            onChange={(event) => onChange({ ...query, start: event.target.value || null })}
          />
        </div>
        <div className="smarter-report-control">
          <label htmlFor={toId}>{gettext("To")}</label>
          <input
            id={toId}
            type="date"
            className="form-control form-control-sm"
            min={earliest}
            value={query.end ?? ""}
            onChange={(event) => onChange({ ...query, end: event.target.value || null })}
          />
        </div>
        {hasGranularity && (
          <div className="smarter-report-control">
            <label htmlFor={granularityId}>{gettext("Period")}</label>
            <select
              id={granularityId}
              className="form-select form-select-sm"
              value={query.granularity ?? "day"}
              onChange={(event) => onChange({ ...query, granularity: event.target.value === "week" ? "week" : "day" })}
            >
              <option value="day">{gettext("Day")}</option>
              <option value="week">{gettext("Week")}</option>
            </select>
          </div>
        )}
      </div>
      {earliest && (
        <p className="smarter-report-muted mt-2 mb-0">
          {interpolate(gettext("Older events are deleted, so a range starts no earlier than %(earliest)s."), {
            earliest,
          })}
        </p>
      )}
    </div>
  );
}
