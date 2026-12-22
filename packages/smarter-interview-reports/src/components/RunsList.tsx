/**
 * RunsList React Component
 *
 * An Interview's runs over a range of days, newest first, a page at a time: each run's LLMClient, start, status and
 * result, and, once it ended, its answers. "Show more" fetches the next page. See
 * smarter.apps.frontoffice.interview.reports.build_runs_page in the Smarter backend.
 *
 * A run's answers can hold personal data, so the list is left out of the printed report, and nothing of a run is
 * logged.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - interviewId (number): The Interview's id.
 * - query (InterviewReportQuery): The range of days.
 *
 * Usage:
 * <RunsList sessionContext={sessionContext} interviewId={12} query={{ start: null, end: null }} />
 */
import { gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { formatWhen, NO_PRINT_CLASS } from "@smarter/common/reports";
import { useInfiniteQuery } from "@tanstack/react-query";

import type { InterviewReportQuery, InterviewRun } from "../contract.gen";
import { fetchInterviewRuns, INTERVIEW_REPORTS_QUERY_KEY } from "../lib/api";
import { formatMoney, passedName, statusName } from "../lib/labels";

export interface RunsListProps {
  sessionContext: SessionContext;
  interviewId: number;
  query: InterviewReportQuery;
  /** The currency of an order's totals, or null for any other mode. */
  currency?: string | null;
}

/** What a run came to: its score, an order's total, a triage's route, and what the submit tool said. */
function runResult(run: InterviewRun, currency: string | null | undefined): string {
  const parts: string[] = [];
  if (run.score !== null && run.score !== undefined && run.maxScore) {
    parts.push(interpolate(gettext("%(score)s of %(max)s"), { score: String(run.score), max: String(run.maxScore) }));
  }
  const passed = passedName(run.passed);
  if (passed) parts.push(passed);
  if (run.orderTotal !== null && run.orderTotal !== undefined && currency) {
    parts.push(formatMoney(run.orderTotal, currency));
  }
  if (run.route) parts.push(run.route);
  if (run.submission === "accepted") parts.push(gettext("Submitted"));
  if (run.submission === "rejected") parts.push(gettext("Refused by the submit tool"));
  return parts.join(" · ");
}

/** A run's answers, as a list of questions and what the person answered. */
function RunAnswers({ run }: { run: InterviewRun }) {
  if (run.answers.length === 0) return <span className="text-muted">{gettext("No answers until the run ends.")}</span>;
  return (
    <dl className="mb-0">
      {run.answers.map((answer) => (
        <div key={answer.step} className="mb-1">
          <dt className="fw-semibold">{answer.question}</dt>
          <dd className="mb-0">{[...answer.picks, answer.other].filter(Boolean).join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RunsList({ sessionContext, interviewId, query, currency }: RunsListProps) {
  const queryClient = useSmarterQueryClient();
  const runs = useInfiniteQuery(
    {
      queryKey: [INTERVIEW_REPORTS_QUERY_KEY, "runs", interviewId, query.start, query.end],
      queryFn: ({ pageParam, signal }) => fetchInterviewRuns(sessionContext, interviewId, query, pageParam, signal),
      initialPageParam: null as number | null,
      getNextPageParam: (page) => page.nextCursor ?? undefined,
    },
    queryClient,
  );
  const rows = runs.data?.pages.flatMap((page) => page.runs) ?? [];
  return (
    <section className={`smarter-reports ${NO_PRINT_CLASS}`} aria-label={gettext("Runs")}>
      <h4 className="smarter-report-heading">{gettext("Runs")}</h4>
      {runs.isPending && <p className="text-muted">{gettext("Loading…")}</p>}
      {runs.error && <div className="alert alert-danger">{runs.error.message}</div>}
      {!runs.isPending && rows.length === 0 && <p className="text-muted">{gettext("No runs in this range.")}</p>}
      {rows.length > 0 && (
        <div className="table-responsive">
          <table className="table table-row-bordered align-top">
            <thead>
              <tr className="fw-bold text-muted">
                <th>{gettext("Started")}</th>
                <th>{gettext("LLMClient")}</th>
                <th>{gettext("Status")}</th>
                <th>{gettext("Result")}</th>
                <th>{gettext("Answers")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((run) => (
                <tr key={run.id}>
                  <td className="text-nowrap">{formatWhen(run.startedAt)}</td>
                  <td>{run.llmclient}</td>
                  <td>{statusName(run.status)}</td>
                  <td>{runResult(run, currency)}</td>
                  <td>
                    <RunAnswers run={run} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {runs.hasNextPage && (
        <button
          type="button"
          className="btn btn-sm btn-light"
          disabled={runs.isFetchingNextPage}
          onClick={() => void runs.fetchNextPage()}
        >
          {gettext("Show more")}
        </button>
      )}
    </section>
  );
}

export default RunsList;
