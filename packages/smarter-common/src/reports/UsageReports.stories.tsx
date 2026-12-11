import type { Meta, StoryObj } from "@storybook/react-vite";

import { formatCost, formatCount } from "../components/ApiKeyManager/format";
import { makeExampleReport, type ExampleReport } from "../mocks/reports";

import { PeriodTrend } from "./charts";
import { breakdownTable, costCell, dayRows, integerCell, type ReportDefinition } from "./reports";
import { ReportTables, StatSummary } from "./tables";
import { UsageReports } from "./UsageReports";

type Metric = "cost" | "requests";

const METRICS: { value: Metric; label: string }[] = [
  { value: "cost", label: "Cost" },
  { value: "requests", label: "Requests" },
];

const REPORTS: ReportDefinition[] = [
  {
    kind: "period",
    name: "Usage by period",
    description: "Requests and cost per day, week, month or year.",
    takesGranularity: true,
    takesUser: true,
    takesApiKey: true,
    takesRanking: false,
  },
  {
    kind: "user",
    name: "Usage by user",
    description: "Only for an account's admins.",
    takesGranularity: false,
    takesUser: false,
    takesApiKey: true,
    takesRanking: false,
  },
];

/** A tab of example reports, whose api answers at once, without a request. */
function ExampleReports({ report }: { report: ExampleReport }) {
  return (
    <UsageReports<ReportDefinition, Metric, ExampleReport>
      queryKey={["smarter-example-usage", report.scope]}
      fetchReport={async () => report}
      reports={REPORTS}
      rankingMetrics={METRICS}
      whyNot={(definition, scope) =>
        definition.kind === "user" && scope === "own" ? "Only an account's admins see other users' usage." : null
      }
      resourceName={(answer) => answer.name}
      subject={(answer, range) => `Example ${answer.name} · ${range}`}
      ownScopeNote="Your own usage only."
      renderBody={({ report: answer }) => (
        <>
          <StatSummary
            stats={[
              { value: formatCount(answer.totals.requests), label: "Requests" },
              { value: formatCost(answer.totals.cost), label: "Cost" },
            ]}
          />
          <PeriodTrend periods={answer.periods} granularity={answer.granularity} metrics={METRICS} />
          <ReportTables
            tables={[
              breakdownTable(
                "Usage by day",
                "by-day",
                "Day",
                dayRows(answer.periods, "day"),
                answer.totals,
                {
                  columns: [
                    { header: "Requests", csvHeader: "requests", numeric: true },
                    { header: "Cost", csvHeader: "cost_usd", numeric: true },
                  ],
                  cells: (usage) => [integerCell(usage.requests), costCell(usage.cost)],
                },
                "No usage.",
              ),
            ]}
            resourceName={answer.name}
            report={answer}
          />
        </>
      )}
    />
  );
}

/** A resource's Reports tab, as @smarter/common/reports draws it: the menu, the parameters, and the document. */
const meta = {
  title: "Common/UsageReports",
  component: ExampleReports,
  args: { report: makeExampleReport() },
} satisfies Meta<typeof ExampleReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An account admin's reports. */
export const Default: Story = {};

/** A user who sees their own usage only: the report by user is disabled. */
export const OwnUsage: Story = {
  args: { report: makeExampleReport({ scope: "own" }) },
};
