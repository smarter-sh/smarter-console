/**
 * ModelCosts React Component
 *
 * What each model of every Provider cost over a range, the last 30 days at first: the models whose calls had no price,
 * the range's totals, their trend by day, week or month, and one row per model, the costliest first, whose name opens
 * the model's report. See smarter.apps.backoffice.provider.reports.model_costs in the Smarter backend.
 *
 * Whose calls are counted is the backend's decision: a superuser's report counts everyone's, an administrator's their
 * account's, and anyone else's their own.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - query (RangeQuery): The range and its periods.
 * - onChangeQuery ((query: RangeQuery) => void): Changes them.
 * - onSelectModel ((model: ModelKey) => void): Opens a model's report.
 */
import {
  formatCost,
  formatCount,
  gettext,
  interpolate,
  ngettext,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import {
  NO_PRINT_CLASS,
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  ReportTableView,
  StatSummary,
  tableCsvFileName,
  type RangeQuery,
  type ReportTable,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { ModelCostsReport } from "../../contract.gen";
import { METRICS } from "../Reports/format";
import { periodTable } from "../Reports/reports";

import { fetchModelCosts, MODEL_COSTS_QUERY_KEY, type ModelKey } from "./api";
import { modelsTable, unpricedRows, unpricedTable } from "./tables";

export interface ModelCostsProps {
  sessionContext: SessionContext;
  query: RangeQuery;
  onChangeQuery: (query: RangeQuery) => void;
  onSelectModel: (model: ModelKey) => void;
}

/** The name of the report, for its CSV files' names. */
const REPORT_NAME = "model-costs";

/** The link to where a superuser sets the LLM prices. */
export function PricesLink({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a className={`btn btn-sm btn-light border ${NO_PRINT_CLASS}`} href={url}>
      {gettext("Set the LLM prices")}
    </a>
  );
}

/** The models whose calls had no price, and what that means, or nothing if every call had one. */
function Unpriced({ report, table }: { report: ModelCostsReport; table: ReportTable }) {
  if (unpricedRows(report).length === 0) return null;
  const count = report.totals.unpricedRequests;
  return (
    <section className="smarter-report-section">
      <div className="alert alert-warning d-flex flex-wrap align-items-center gap-3 mb-4" role="status">
        <span className="flex-grow-1">
          {count > 0
            ? interpolate(
                ngettext(
                  "%(count)s call has no cost, because its model had no LLM price. A budget that limits cost doesn't " +
                    "count it. A price applies to later calls only.",
                  "%(count)s calls have no cost, because their models had no LLM price. A budget that limits cost " +
                    "doesn't count them. A price applies to later calls only.",
                  count,
                ),
                { count: formatCount(count) },
              )
            : gettext(
                "A model without an LLM price has no cost, and a budget that limits cost doesn't count its calls.",
              )}
        </span>
        <PricesLink url={report.pricesUrl} />
      </div>
      <ReportTableView table={table} fileName={tableCsvFileName(REPORT_NAME, report, table)} />
    </section>
  );
}

/** What the reader of the report needs to know: its range, whose calls it counts, and how models are named. */
function Notes({ report }: { report: ModelCostsReport }) {
  return (
    <div className="smarter-report-muted">
      <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
      <div>
        {gettext(
          "A model is named as its calls were charged, so a dated release has a row of its own. Costs are at Smarter's " +
            "LLM prices.",
        )}
      </div>
      {report.scope === "own" && <div>{gettext("Your own calls only.")}</div>}
    </div>
  );
}

export function ModelCosts({ sessionContext, query, onChangeQuery, onSelectModel }: ModelCostsProps) {
  const queryClient = useSmarterQueryClient();
  const costsQuery = useQuery(
    {
      queryKey: [MODEL_COSTS_QUERY_KEY, query.granularity, query.start, query.end],
      queryFn: ({ signal }) => fetchModelCosts(sessionContext, query, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = costsQuery.data;
  return (
    <div id="model-costs-report" className="smarter-reports">
      <RangeControls query={query} onChange={onChangeQuery} hasGranularity hasMonths />
      <ReportStatus isPending={costsQuery.isPending} error={costsQuery.error} />
      {report && (
        <PrintableReport
          heading={gettext("Model costs")}
          printTitle={interpolate(gettext("Model costs, %(start)s to %(end)s"), {
            start: report.start,
            end: report.end,
          })}
          details={<Notes report={report} />}
        >
          <Unpriced report={report} table={unpricedTable(report, onSelectModel)} />
          <StatSummary
            stats={[
              { value: formatCost(report.totals.cost), label: gettext("Cost") },
              { value: formatCount(report.totals.requests), label: gettext("Calls") },
              { value: formatCount(report.totals.totalTokens), label: gettext("Tokens") },
              { value: formatCount(report.totals.unpricedRequests), label: gettext("Unpriced calls") },
            ]}
          />
          <PeriodTrend periods={report.periods} granularity={report.granularity} metrics={METRICS} />
          {/* each on a row of its own: the models have many columns, and the periods many rows. */}
          <ReportTables tables={[modelsTable(report, onSelectModel)]} resourceName={REPORT_NAME} report={report} />
          <ReportTables tables={[periodTable(report)]} resourceName={REPORT_NAME} report={report} />
        </PrintableReport>
      )}
    </div>
  );
}
