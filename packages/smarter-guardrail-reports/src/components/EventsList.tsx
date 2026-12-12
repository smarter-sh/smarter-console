/**
 * EventsList React Component
 *
 * Guardrail events, newest first, a page at a time: when, which guardrail, what it screened, the outcome, what
 * triggered it, and whether a person reviewed it. Filters keep those of a category, an outcome, a review, or a source,
 * which is chosen by its name in a row. They cover every day that the backend keeps.
 *
 * Flagged and escalated events await review. Whoever may review an event (its canReview: an administrator of its
 * account, or a superuser) selects it, and marks it as reviewed; nobody else has the checkboxes.
 *
 * An event excerpts a prompt: it is shown here, but never printed, logged, or written to a CSV file.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - guardrail (string | null): Only this guardrail's, as lib/choices writes it, or null for every guardrail's.
 * - source (EventSource | null), onSelectSource: The source filter, which a detail's table of sources sets too.
 * - initialReview ("awaiting" | "reviewed" | null, optional): The review filter at first.
 * - onSelectGuardrail ((choice: string) => void, optional): Opens a guardrail; with it, the events name theirs.
 * - filter (ReactNode, optional): A filter of the parent's, beside these.
 *
 * Usage:
 * <EventsList sessionContext={sessionContext} guardrail="12" source={source} onSelectSource={setSource} />
 */
import {
  gettext,
  interpolate,
  ngettext,
  SkeletonChart,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import { formatInteger, formatWhen } from "@smarter/common/reports";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { useId, useState, type ReactNode } from "react";

import type { GuardrailEventsQuery, GuardrailReportEvent } from "../contract.gen";
import { fetchGuardrailEvents, GUARDRAIL_REPORTS_QUERY_KEY, reviewEvents, type EventFilters } from "../lib/api";
import { guardrailChoice, guardrailFilter } from "../lib/choices";
import {
  categoryNames,
  DISPOSITION_BADGES,
  dispositionNames,
  scopeNote,
  sourceName,
  stageNames,
  type Category,
  type Disposition,
} from "../lib/labels";
import { eventSource, type EventSource } from "../lib/reports";

type Review = NonNullable<GuardrailEventsQuery["review"]>;

export interface EventsListProps {
  sessionContext: SessionContext;
  guardrail: string | null;
  source: EventSource | null;
  onSelectSource: (source: EventSource | null) => void;
  initialReview?: Review | null;
  onSelectGuardrail?: (choice: string) => void;
  filter?: ReactNode;
}

interface SelectFilterProps<V extends string> {
  label: string;
  value: V | null;
  names: Partial<Record<V, string>>;
  onChange: (value: V | null) => void;
}

/** A filter of the events: one of some values, or all. */
function SelectFilter<V extends string>({ label, value, names, onChange }: SelectFilterProps<V>) {
  const id = useId();
  return (
    <div className="smarter-report-control">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className="form-select form-select-sm"
        value={value ?? ""}
        onChange={(event) => onChange((event.target.value as V) || null)}
      >
        <option value="">{gettext("All")}</option>
        {Object.entries<string | undefined>(names).map(([option, name]) => (
          <option key={option} value={option}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Whether the user may mark an event as reviewed now. */
function isReviewable(event: GuardrailReportEvent): boolean {
  return event.awaitingReview && event.canReview;
}

/** What triggered a guardrail: the excerpt, why, how sure it was, and why it failed to run, if it did. */
function Trigger({ event }: { event: GuardrailReportEvent }) {
  return (
    <>
      {event.excerpt && <div className="text-gray-900">{event.excerpt}</div>}
      {event.rationale && <div className="smarter-report-muted">{event.rationale}</div>}
      {event.confidence !== null && (
        <div className="smarter-report-muted">
          {interpolate(gettext("Confidence: %(confidence)s"), { confidence: event.confidence.toFixed(2) })}
        </div>
      )}
      {event.error && <div className="text-danger">{event.error}</div>}
    </>
  );
}

/** Whether an event was reviewed, by whom and when, or awaits it, or needs none. */
function ReviewState({ event }: { event: GuardrailReportEvent }) {
  if (event.awaitingReview) return <span className="badge badge-light-warning">{gettext("Awaiting review")}</span>;
  if (!event.reviewed) return <>—</>;
  return (
    <>
      <div>
        {event.reviewedBy
          ? interpolate(gettext("Reviewed by %(username)s"), { username: event.reviewedBy })
          : gettext("Reviewed")}
      </div>
      {event.reviewedAt && <div className="smarter-report-muted">{formatWhen(event.reviewedAt)}</div>}
    </>
  );
}

interface EventRowProps {
  event: GuardrailReportEvent;
  /** Whether the table has a column of checkboxes. */
  hasSelection: boolean;
  isSelected: boolean;
  onToggle: () => void;
  onSelectSource: (source: EventSource) => void;
  onSelectGuardrail?: (choice: string) => void;
}

function EventRow({ event, hasSelection, isSelected, onToggle, onSelectSource, onSelectGuardrail }: EventRowProps) {
  const source = eventSource({ kind: event.sourceKind, sourceId: event.sourceId, name: event.sourceName });
  const sourceText = sourceName(event.sourceKind, event.sourceName);
  const choice = guardrailChoice({ guardrailId: event.guardrailId, name: event.guardrailName });
  return (
    <tr>
      {hasSelection && (
        <td>
          {isReviewable(event) && (
            <input
              type="checkbox"
              className="form-check-input"
              checked={isSelected}
              onChange={onToggle}
              aria-label={interpolate(gettext("Select event %(id)s"), { id: event.id })}
            />
          )}
        </td>
      )}
      <th scope="row" className="fw-normal text-nowrap">
        {formatWhen(event.createdAt)}
      </th>
      {onSelectGuardrail && (
        <td>
          {event.guardrailId === null ? (
            interpolate(gettext("%(name)s (deleted)"), { name: event.guardrailName })
          ) : (
            <button type="button" className="btn btn-link p-0 fs-7" onClick={() => onSelectGuardrail(choice)}>
              {event.guardrailName}
            </button>
          )}
        </td>
      )}
      <td>
        {source ? (
          <button type="button" className="btn btn-link p-0 fs-7" onClick={() => onSelectSource(source)}>
            {sourceText}
          </button>
        ) : (
          sourceText
        )}
        <div className="smarter-report-muted">{stageNames()[event.stage]}</div>
      </td>
      <td>
        <span className={`badge ${DISPOSITION_BADGES[event.disposition]}`}>
          {dispositionNames()[event.disposition]}
        </span>
      </td>
      <td>{categoryNames()[event.category]}</td>
      <td className="text-end">{event.severity}</td>
      <td className="text-wrap text-break min-w-250px">
        <Trigger event={event} />
      </td>
      <td>
        <ReviewState event={event} />
      </td>
    </tr>
  );
}

export function EventsList({
  sessionContext,
  guardrail,
  source,
  onSelectSource,
  initialReview = null,
  onSelectGuardrail,
  filter,
}: EventsListProps) {
  const [category, setCategory] = useState<Category | null>(null);
  const [disposition, setDisposition] = useState<Disposition | null>(null);
  const [review, setReview] = useState<Review | null>(initialReview);
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const queryClient = useSmarterQueryClient();

  const filters: EventFilters = { ...guardrailFilter(guardrail), category, disposition, review };
  if (source) filters[source.kind] = source.id;
  const query = useInfiniteQuery(
    {
      queryKey: [GUARDRAIL_REPORTS_QUERY_KEY, "events", filters],
      queryFn: ({ pageParam, signal }) => fetchGuardrailEvents(sessionContext, filters, pageParam, signal),
      initialPageParam: null as number | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
    queryClient,
  );
  const mutation = useMutation(
    {
      mutationFn: (eventIds: number[]) => reviewEvents(sessionContext, eventIds),
      onSuccess: () => setChosen(new Set()),
      // after a failure too: some of the events may have been marked.
      onSettled: () => queryClient.invalidateQueries({ queryKey: [GUARDRAIL_REPORTS_QUERY_KEY] }),
    },
    queryClient,
  );

  const pages = query.data?.pages ?? [];
  const events = pages.flatMap((page) => page.events);
  const latest = pages.at(0);
  // only what is on the screen can be marked: an event that a filter hid since isn't.
  const reviewable = events.filter(isReviewable).map((event) => event.id);
  const selected = reviewable.filter((id) => chosen.has(id));
  const hasSelection = reviewable.length > 0;
  const isAllSelected = hasSelection && selected.length === reviewable.length;

  function toggle(id: number) {
    const next = new Set(chosen);
    if (!next.delete(id)) next.add(id);
    setChosen(next);
  }

  return (
    <>
      <div className="smarter-report-controls">
        {filter}
        <SelectFilter label={gettext("Category")} value={category} names={categoryNames()} onChange={setCategory} />
        <SelectFilter
          label={gettext("Outcome")}
          value={disposition}
          names={dispositionNames()}
          onChange={setDisposition}
        />
        <SelectFilter<Review>
          label={gettext("Review")}
          value={review}
          names={{ awaiting: gettext("Awaiting review"), reviewed: gettext("Reviewed") }}
          onChange={setReview}
        />
        {source && (
          <button type="button" className="btn btn-sm btn-light border" onClick={() => onSelectSource(null)}>
            <i className="ki-outline ki-cross fs-5" aria-hidden="true" />
            {interpolate(gettext("Source: %(source)s"), { source: sourceName(source.kind, source.name) })}
          </button>
        )}
        {hasSelection && (
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={selected.length === 0 || mutation.isPending}
            onClick={() => mutation.mutate(selected)}
          >
            {interpolate(gettext("Mark reviewed (%(count)s)"), { count: selected.length })}
          </button>
        )}
      </div>

      {latest && scopeNote(latest.scope) && <div className="smarter-report-muted">{scopeNote(latest.scope)}</div>}
      {mutation.isSuccess && (
        <div className="smarter-report-muted" role="status">
          {interpolate(
            ngettext(
              "%(count)s event marked as reviewed.",
              "%(count)s events marked as reviewed.",
              mutation.data.reviewed,
            ),
            { count: formatInteger(mutation.data.reviewed) },
          )}
        </div>
      )}
      {mutation.isError && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {mutation.error.message}
        </div>
      )}
      {query.isError && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {query.error.message}
        </div>
      )}
      {query.isPending && <SkeletonChart height={200} />}
      {query.isSuccess && events.length === 0 && (
        <p className="smarter-report-muted mb-0">
          {review === "awaiting" ? gettext("No events await review.") : gettext("No events match.")}
        </p>
      )}

      {events.length > 0 && (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 smarter-report-table">
            <thead>
              <tr className="text-muted fw-semibold">
                {hasSelection && (
                  <th scope="col">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={isAllSelected}
                      onChange={() => setChosen(new Set(isAllSelected ? [] : reviewable))}
                      aria-label={gettext("Select every event shown that awaits review")}
                    />
                  </th>
                )}
                <th scope="col">{gettext("When")}</th>
                {onSelectGuardrail && <th scope="col">{gettext("Guardrail")}</th>}
                <th scope="col">{gettext("Source")}</th>
                <th scope="col">{gettext("Outcome")}</th>
                <th scope="col">{gettext("Category")}</th>
                <th scope="col" className="text-end">
                  {gettext("Severity")}
                </th>
                <th scope="col">{gettext("What triggered it")}</th>
                <th scope="col">{gettext("Review")}</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  hasSelection={hasSelection}
                  isSelected={chosen.has(event.id)}
                  onToggle={() => toggle(event.id)}
                  onSelectSource={onSelectSource}
                  onSelectGuardrail={onSelectGuardrail}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {events.length > 0 && (
        <div className="d-flex gap-3 align-items-center">
          <span className="smarter-report-muted">
            {interpolate(ngettext("%(count)s event shown", "%(count)s events shown", events.length), {
              count: formatInteger(events.length),
            })}
          </span>
          {query.hasNextPage && (
            <button
              type="button"
              className="btn btn-sm btn-light border"
              onClick={() => void query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
            >
              {query.isFetchingNextPage ? gettext("Loading…") : gettext("Load more")}
            </button>
          )}
        </div>
      )}
    </>
  );
}

export default EventsList;
