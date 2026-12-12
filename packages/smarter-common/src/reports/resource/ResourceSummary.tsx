/**
 * ResourceSummary React Components
 *
 * The usage summary of a kind of resource, e.g. every LLMClient that the user may read: each one's requests, errors,
 * calls, tokens and cost over a range, the costliest first, with those that nobody used, and when each was last used,
 * so that unused ones can be found. See build_summary in the backend's smarter.lib.reports.engine.usage.
 *
 * - ResourceSummary: the summary, with its range, which the user changes, and its table, which they print or download
 *   as CSV. By default, the range is the last 12 months. With onSelectResource, a resource's name opens its own
 *   reports.
 * - ResourceSummaryButton: a list's toolbar button (see TabbedViewContext.toolbarActions) that opens the summary in a
 *   dialog.
 *
 * Who sees what is the backend's decision, as for a resource's own reports.
 *
 * Usage:
 * <ResourceSummaryButton sessionContext={sessionContext} kind="llmclient" title={gettext("LLMClient usage")} />
 */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { SkeletonChart } from "../../components/Skeleton";
import { gettext, interpolate } from "../../lib/i18n";
import { Modal } from "../../lib/modalDialogue";
import { useSmarterQueryClient } from "../../lib/query";
import type { SessionContext } from "../../lib/Types";
import { CHART_HEIGHT } from "../charts";
import { PrintableReport } from "../document";
import { blankCell, costCell, integerCell, nameCell, totalsRow, type ReportTable } from "../reports";
import { ReportTableView } from "../tables";
import "../styles.css";

import { fetchSummary, RESOURCE_SUMMARY_QUERY_KEY, type ResourceReportKind } from "./api";
import type { ResourceUsageSummary } from "./contract.gen";
import { ResourceTotals } from "./ResourceReports";

export interface ResourceSummaryProps {
  sessionContext: SessionContext;
  kind: ResourceReportKind;
  /** The summary's title, e.g. "LLMClient usage", for its document and its CSV file's name. */
  title: string;
  /** Opens a resource's own reports, from its name in the table. By default, the names are plain text. */
  onSelectResource?: (resourceId: string) => void;
}

/** A range: null for the api's default end, or start. */
interface Range {
  start: string | null;
  end: string | null;
}

/** When a resource was last used, in the browser's time zone, or "Never" if it wasn't, as far back as Smarter knows. */
export function lastUsed(lastUsedAt: string | null): string {
  if (!lastUsedAt) return gettext("Never");
  return new Date(lastUsedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/**
 * The summary as a table: a row per resource, the costliest first, as the api sorts them, with the totals.
 *
 * @param summary - The api's answer.
 * @param onSelectResource - Opens a resource's own reports, from its name, or undefined for plain names.
 */
export function summaryTable(
  summary: ResourceUsageSummary,
  onSelectResource?: (resourceId: string) => void,
): ReportTable {
  const table: ReportTable = {
    title: gettext("Usage by resource"),
    csvName: "usage-summary",
    columns: [
      { header: gettext("Name"), csvHeader: "name" },
      { header: gettext("Requests"), csvHeader: "requests", numeric: true },
      { header: gettext("Errors"), csvHeader: "errors", numeric: true },
      { header: gettext("Calls"), csvHeader: "calls", numeric: true },
      { header: gettext("Total tokens"), csvHeader: "total_tokens", numeric: true },
      { header: gettext("Cost"), csvHeader: "cost_usd", numeric: true },
      { header: gettext("Last used"), csvHeader: "last_used_at" },
    ],
    rows: [],
    totals: null,
    empty: gettext("You have none of these resources."),
  };
  const usage = (row: ResourceUsageSummary["totals"]) => [
    integerCell(row.requests),
    integerCell(row.errors),
    integerCell(row.calls),
    integerCell(row.totalTokens),
    costCell(row.cost),
  ];
  for (const row of summary.resources) {
    const name = nameCell(row.name);
    if (onSelectResource) name.onSelect = () => onSelectResource(row.resourceId);
    table.rows.push([name, ...usage(row), { text: lastUsed(row.lastUsedAt), csv: row.lastUsedAt ?? "" }]);
  }
  table.totals = [...totalsRow(usage(summary.totals)), blankCell()];
  return table;
}

/** A kind's summary, with its range. */
export function ResourceSummary({ sessionContext, kind, title, onSelectResource }: ResourceSummaryProps) {
  const ids = { start: useId(), end: useId() };
  const [draft, setDraft] = useState<Range>({ start: null, end: null });
  const [range, setRange] = useState<Range>({ start: null, end: null });
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [RESOURCE_SUMMARY_QUERY_KEY, kind, range],
      queryFn: ({ signal }) => fetchSummary(sessionContext, kind, range, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const summary = query.data;
  const unused = summary ? summary.resources.filter((row) => row.requests === 0 && row.calls === 0).length : 0;

  return (
    <div className="smarter-reports">
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Enter in a date runs the report: the dialog around the summary must not take it as its own Close. */}
      <form
        className="smarter-report-controls"
        aria-label={interpolate(gettext("Parameters of %(report)s"), { report: title })}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.stopPropagation();
        }}
        onSubmit={(event) => {
          event.preventDefault();
          setRange(draft);
        }}
      >
        <div className="smarter-report-control">
          <label htmlFor={ids.start}>{gettext("From")}</label>
          <input
            id={ids.start}
            type="date"
            className="form-control form-control-sm"
            value={draft.start ?? summary?.start ?? ""}
            onChange={(event) => setDraft({ ...draft, start: event.target.value || null })}
          />
        </div>
        <div className="smarter-report-control">
          <label htmlFor={ids.end}>{gettext("To")}</label>
          <input
            id={ids.end}
            type="date"
            className="form-control form-control-sm"
            value={draft.end ?? summary?.end ?? ""}
            onChange={(event) => setDraft({ ...draft, end: event.target.value || null })}
          />
        </div>
        <div className="smarter-report-control-inline">
          <button type="submit" className="btn btn-sm btn-primary">
            {gettext("Run report")}
          </button>
        </div>
      </form>
      {query.isError && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The usage report failed: %(error)s"), { error: query.error.message })}
        </div>
      )}
      {query.isPending && <SkeletonChart height={CHART_HEIGHT} />}
      {summary && (
        <PrintableReport
          heading={title}
          printTitle={title}
          details={
            <>
              <div className="smarter-report-muted">
                {interpolate(gettext("%(start)s to %(end)s (UTC)"), { start: summary.start, end: summary.end })}
              </div>
              <div className="smarter-report-muted">
                {summary.scope === "own" && `${gettext("Your own requests only.")} `}
                {interpolate(gettext("%(count)s of %(total)s unused in this range."), {
                  count: unused,
                  total: summary.resources.length,
                })}
              </div>
            </>
          }
        >
          <ResourceTotals totals={summary.totals} />
          <ReportTableView
            table={summaryTable(summary, onSelectResource)}
            fileName={`${kind}-usage-summary-${summary.start}-${summary.end}.csv`}
          />
        </PrintableReport>
      )}
    </div>
  );
}

/** A list's toolbar button that opens its kind's usage summary in a dialog. */
export function ResourceSummaryButton(props: ResourceSummaryProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-sm btn-light border" onClick={() => setOpen(true)}>
        <i className="ki-outline ki-chart-simple fs-5 me-1" aria-hidden="true" />
        {props.title}
      </button>
      {open && (
        <Modal show title={props.title} size="xl" onClose={() => setOpen(false)}>
          <ResourceSummary {...props} />
        </Modal>
      )}
    </>
  );
}

export default ResourceSummary;
