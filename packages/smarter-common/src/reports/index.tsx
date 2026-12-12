/**
 * @smarter/common/reports: a resource's usage reports tab (UsageReports), and the charts, tables, formatting and
 * printing that its reports are built from. A Proxy's and a Provider's Reports tabs use it. The resource usage
 * reports (./resource) build on it: the Reports and History tabs, and the usage summary, of LLMClients, API keys,
 * Custom Domains, LLM tools, Extensions, MCPClients, Vectorsearches and Vectorstores, which share one api contract.
 *
 * It is a subpath of its own, apart from @smarter/common's index, because its charts are drawn with recharts: only
 * the pages that show reports, which the console loads lazily, download it, not the console's first load.
 *
 * Its stylesheet, which every report shares, is imported by the modules that draw a report (UsageReports.tsx,
 * charts.tsx, tables.tsx) and by reports.ts, whose helpers views such as the Proxy's History use to draw their own,
 * never by this index: the package's sideEffects make it free of side effects, so a production build skips it, and a
 * stylesheet that only it imported was left out of the console's build.
 */
export {
  CHART_HEIGHT,
  chartTitle,
  PeriodChart,
  PeriodTrend,
  periodChartRows,
  tooltipLabel,
  tooltipValue,
  TrendChart,
} from "./charts";
export type { ChartRow, TrendChartProps } from "./charts";
export { BackButton, RangeControls, ReportStatus, ReportTerms } from "./controls";
export type { BackButtonProps, RangeControlsProps, RangeQuery, ReportStatusProps, ReportTerm } from "./controls";
export {
  csvField,
  datedPeriods,
  formatDuration,
  formatInteger,
  formatMetric,
  formatMetricInFull,
  formatPercent,
  formatWhen,
  GRANULARITIES,
  metricName,
  periodLabel,
  periodName,
} from "./format";
export type { Granularity, MetricOption } from "./format";
export { PrintableReport } from "./document";
export type { PrintableReportProps } from "./document";
export { fetchReport, readReport, withQuery } from "./fetch";
export { NO_PRINT_CLASS, printElement } from "./print";
export {
  UNATTRIBUTED,
  accountName,
  apiKeyName,
  blankCell,
  breakdownTable,
  costCell,
  COST_TOLERANCE,
  currentBillingPeriod,
  dayCell,
  dayRows,
  describeFilters,
  durationCell,
  filterOptions,
  findReport,
  footingProblems,
  footTable,
  integerCell,
  modelName,
  NO_API_KEY,
  nameCell,
  percentCell,
  periodRows,
  reportQuery,
  tableCsv,
  tableCsvFileName,
  TOP_COUNT,
  topTable,
  totalsRow,
  unattributedName,
  userName,
  whenCell,
} from "./reports";
export type {
  CellFormat,
  FilterOption,
  FootedTotals,
  FootingError,
  NamedUsage,
  ReportCell,
  ReportColumn,
  ReportDefinition,
  ReportParameters,
  ReportTable,
  UsageColumns,
  UsageQuery,
  UsageReportBase,
  UsageScope,
} from "./reports";
export { ReportTables, ReportTableView, Stat, StatSummary } from "./tables";
export { UsageReports } from "./UsageReports";
export {
  fetchHistoryPage,
  fetchSummary,
  fetchUsageReport,
  historyUrl,
  RESOURCE_HISTORY_QUERY_KEY,
  RESOURCE_REPORT_URLS,
  RESOURCE_SUMMARY_QUERY_KEY,
  RESOURCE_USAGE_QUERY_KEY,
  summaryUrl,
  usageUrl,
} from "./resource/api";
export type { ResourceReportKind } from "./resource/api";
export type * from "./resource/contract.gen";
export { ResourceHistory } from "./resource/ResourceHistory";
export type { ResourceHistoryProps } from "./resource/ResourceHistory";
export { ResourceReports, ResourceTotals } from "./resource/ResourceReports";
export type { ResourceReportsProps } from "./resource/ResourceReports";
export { ResourceSummary, ResourceSummaryButton } from "./resource/ResourceSummary";
export type { ResourceSummaryProps } from "./resource/ResourceSummary";
export { resourceReportTabs } from "./resource/tabs";
export type { ReportBodyContext, UsageReportsProps } from "./UsageReports";
