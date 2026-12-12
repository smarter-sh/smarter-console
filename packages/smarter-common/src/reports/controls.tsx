/**
 * The parts around a report that isn't a tab of UsageReports, such as a guardrail's, an account's or a class's:
 *
 * - RangeControls: its range, From and To, and, for a report by day, week or month, its periods;
 * - ReportStatus: what it shows before its answer, or instead of it;
 * - BackButton: returns to the list that it was opened from;
 * - ReportTerms: what its subject is, as a list of terms and their values.
 *
 * Only ReportTerms is printed.
 */
import { useId } from "react";

import { gettext } from "../lib/i18n";

import { GRANULARITIES } from "./format";
import { NO_PRINT_CLASS } from "./print";

import "./styles.css";

/** A range, start and end as YYYY-MM-DD, or null for the api's default, and the length of its periods. */
export interface RangeQuery {
  start?: string | null;
  end?: string | null;
  granularity?: "day" | "week" | "month";
}

/** The lengths of the periods that the controls offer, in order. */
const PERIOD_GRANULARITIES = ["day", "week", "month"] as const;

export interface RangeControlsProps<Q extends RangeQuery> {
  query: Q;
  onChange: (query: Q) => void;
  /** The first day that a range may have, if the backend deletes what is older. */
  earliest?: string;
  /** A line under the controls, e.g. why a range can't start earlier. */
  note?: string;
  /** Whether the report is by day or week, which the user chooses. */
  hasGranularity?: boolean;
  /** Whether a report that has a granularity may be by month too. */
  hasMonths?: boolean;
}

export function RangeControls<Q extends RangeQuery>({
  query,
  onChange,
  earliest,
  note,
  hasGranularity = false,
  hasMonths = false,
}: RangeControlsProps<Q>) {
  const fromId = useId();
  const toId = useId();
  const granularityId = useId();
  const offered = PERIOD_GRANULARITIES.filter((granularity) => granularity !== "month" || hasMonths);
  function chooseGranularity(value: string) {
    const granularity = offered.find((candidate) => candidate === value);
    onChange({ ...query, granularity });
  }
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
              onChange={(event) => chooseGranularity(event.target.value)}
            >
              {GRANULARITIES.filter((option) => offered.some((granularity) => granularity === option.value)).map(
                (option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ),
              )}
            </select>
          </div>
        )}
      </div>
      {note && <p className="smarter-report-muted mt-2 mb-0">{note}</p>}
    </div>
  );
}

export interface ReportStatusProps {
  /** Whether there is no answer yet. */
  isPending: boolean;
  /** The query's error, whose message is the api's. */
  error: Error | null;
}

export function ReportStatus({ isPending, error }: ReportStatusProps) {
  return (
    <>
      {isPending && <p className="text-muted">{gettext("Loading…")}</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error.message}
        </div>
      )}
    </>
  );
}

export interface BackButtonProps {
  /** Where it returns to, e.g. "Back to the accounts", translated. */
  label: string;
  onBack: () => void;
}

export function BackButton({ label, onBack }: BackButtonProps) {
  return (
    <button type="button" className={`btn btn-sm btn-light align-self-start mb-5 ${NO_PRINT_CLASS}`} onClick={onBack}>
      <i className="ki-outline ki-arrow-left fs-5" aria-hidden="true" />
      {label}
    </button>
  );
}

/** A term, e.g. "Status", and its value. */
export interface ReportTerm {
  term: string;
  value: string;
}

export function ReportTerms({ terms }: { terms: ReportTerm[] }) {
  return (
    <dl className="row fs-7 mb-0">
      {terms.map(({ term, value }) => (
        <div key={term} className="col-sm-6 col-lg-4 d-flex gap-2 mb-2">
          <dt className="text-muted fw-semibold">{term}</dt>
          <dd className="mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
