/**
 * ModelCostDetail React Component
 *
 * One model: its price now, who set it and when it was last checked, its usage over a range as totals, a chart and a
 * table, and who used it: the accounts, users, and the LLMClients, Proxies and Guardrails that called it.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - model (ModelKey): The model.
 * - query (RangeQuery): The range and its periods, the same as every model's report.
 * - onChangeQuery ((query: RangeQuery) => void): Changes them.
 * - onBack (() => void): Returns to every model's report.
 */
import {
  formatCost,
  formatCount,
  gettext,
  interpolate,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import {
  BackButton,
  formatWhen,
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  ReportTerms,
  StatSummary,
  type RangeQuery,
  type ReportTerm,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { ModelCostDetailReport } from "../../contract.gen";
import { METRICS } from "../Reports/format";
import { periodTable } from "../Reports/reports";

import { fetchModelCostDetail, MODEL_COST_DETAIL_QUERY_KEY, type ModelKey } from "./api";
import { PricesLink } from "./ModelCosts";
import { formatPrice, modelDetailTables, priceSourceName, providerPrices } from "./tables";

export interface ModelCostDetailProps {
  sessionContext: SessionContext;
  model: ModelKey;
  query: RangeQuery;
  onChangeQuery: (query: RangeQuery) => void;
  onBack: () => void;
}

/** What the model is, and its price now. */
function priceTerms(report: ModelCostDetailReport): ReportTerm[] {
  const terms: ReportTerm[] = [{ term: gettext("Provider"), value: report.providerName }];
  const { price } = report;
  if (!price) return terms;
  terms.push({ term: gettext("Price per million tokens"), value: formatPrice(price.price) });
  const charged = providerPrices(price);
  if (charged) terms.push({ term: gettext("The provider's prices"), value: charged });
  if (price.model !== report.model) {
    terms.push({ term: gettext("Priced as"), value: price.model });
  }
  terms.push({ term: gettext("Set by"), value: priceSourceName(price.source) });
  const checkedAt = price.checkedAt ? formatWhen(price.checkedAt) : gettext("Never");
  terms.push({ term: gettext("Last checked"), value: checkedAt });
  return terms;
}

/** Whether a url is a web page's, and so safe to link to. */
function isWebUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** The model's price, the page that publishes it, and where a superuser sets it. */
function Price({ report }: { report: ModelCostDetailReport }) {
  const sourceUrl = report.price?.sourceUrl ?? "";
  return (
    <section className="smarter-report-section">
      <ReportTerms terms={priceTerms(report)} />
      {!report.price && (
        <div className="alert alert-warning mb-3" role="status">
          {gettext(
            "This model has no LLM price, so its calls have no cost, and a budget that limits cost doesn't count them.",
          )}
        </div>
      )}
      <div className="d-flex flex-wrap align-items-center gap-3">
        {isWebUrl(sourceUrl) && (
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
            {gettext("The provider's price page")}
          </a>
        )}
        <PricesLink url={report.pricesUrl} />
      </div>
    </section>
  );
}

export function ModelCostDetail({ sessionContext, model, query, onChangeQuery, onBack }: ModelCostDetailProps) {
  const queryClient = useSmarterQueryClient();
  const { providerId, model: name } = model;
  const { granularity, start, end } = query;
  const detailQuery = useQuery(
    {
      queryKey: [MODEL_COST_DETAIL_QUERY_KEY, providerId, name, granularity, start, end],
      queryFn: ({ signal }) => fetchModelCostDetail(sessionContext, model, query, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = detailQuery.data;
  return (
    <div id="model-cost-detail" className="smarter-reports">
      <BackButton label={gettext("Back to every model")} onBack={onBack} />
      <RangeControls query={query} onChange={onChangeQuery} hasGranularity hasMonths />
      <ReportStatus isPending={detailQuery.isPending} error={detailQuery.error} />
      {report && (
        <PrintableReport
          heading={report.model}
          printTitle={`${report.model} — ${report.start} – ${report.end}`}
          details={
            <div className="smarter-report-muted">
              <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
              {report.scope === "own" && <div>{gettext("Your own calls only.")}</div>}
            </div>
          }
        >
          <Price report={report} />
          <StatSummary
            stats={[
              { value: formatCost(report.totals.cost), label: gettext("Cost") },
              { value: formatCount(report.totals.requests), label: gettext("Calls") },
              { value: formatCount(report.totals.totalTokens), label: gettext("Tokens") },
              { value: formatCount(report.totals.unpricedRequests), label: gettext("Unpriced calls") },
            ]}
          />
          <PeriodTrend periods={report.periods} granularity={report.granularity} metrics={METRICS} />
          <ReportTables tables={modelDetailTables(report)} resourceName={report.model} report={report} />
          <ReportTables tables={[periodTable(report)]} resourceName={report.model} report={report} />
        </PrintableReport>
      )}
    </div>
  );
}
