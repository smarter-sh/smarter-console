/**
 * StudentProgress React Component
 *
 * One student's progress: who they are and whether they work; what they did over a range, the last 30 days at first;
 * their milestones, from joining to deploying an LLMClient; their activity by day or week, as a chart and a table; their
 * failed requests; and the resources that they own. It never shows what they, or an LLM, wrote. See
 * smarter.apps.core.account.reports.progress in the Smarter backend.
 *
 * Whose progress may be read is the backend's decision: a student whom the user may not see is not found.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - userProfileId (number): The student's profile id.
 * - query (ProgressQuery): The range and its periods, which the class's report shares.
 * - onChangeQuery ((query: ProgressQuery) => void): Changes them.
 * - onBack (() => void, optional): Returns to the class; without it, there is no Back button.
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  BackButton,
  datedPeriods,
  formatWhen,
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  ReportTerms,
  StatSummary,
  type ReportTerm,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { StudentProgressReport } from "../contract.gen";
import { fetchStudentProgress, STUDENT_PROGRESS_QUERY_KEY, type ProgressQuery } from "../lib/api";
import {
  failuresTable,
  milestonesTable,
  progressEarliestNote,
  progressStatusNames,
  studentMetrics,
  studentPeriodsTable,
} from "../lib/progress";
import { resourcesTable, usageCostText } from "../lib/reports";

import { JournalOff } from "./JournalOff";

export interface StudentProgressProps {
  sessionContext: SessionContext;
  userProfileId: number;
  query: ProgressQuery;
  onChangeQuery: (query: ProgressQuery) => void;
  onBack?: () => void;
}

/** Who the student is, and when they were last here. */
function Profile({ report }: { report: StudentProgressReport }) {
  const { student } = report;
  const terms: ReportTerm[] = [
    { term: gettext("Name"), value: student.fullName || "—" },
    { term: gettext("Email"), value: student.email || "—" },
    { term: gettext("Account"), value: student.companyName || "—" },
    { term: gettext("Status"), value: progressStatusNames()[student.status] },
    { term: gettext("Last login"), value: student.lastLogin ? formatWhen(student.lastLogin) : gettext("Never") },
    { term: gettext("Last active"), value: student.lastActive ? formatWhen(student.lastActive) : "—" },
  ];
  return <ReportTerms terms={terms} />;
}

export function StudentProgress({ sessionContext, userProfileId, query, onChangeQuery, onBack }: StudentProgressProps) {
  const { granularity, start, end } = query;
  const queryClient = useSmarterQueryClient();
  const studentQuery = useQuery(
    {
      queryKey: [STUDENT_PROGRESS_QUERY_KEY, userProfileId, granularity, start, end],
      queryFn: ({ signal }) => fetchStudentProgress(sessionContext, userProfileId, { granularity, start, end }, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = studentQuery.data;
  const student = report?.student;
  return (
    <div id="student-progress-report">
      {onBack && <BackButton label={gettext("Back to the class")} onBack={onBack} />}
      <div className="smarter-reports">
        <RangeControls
          query={query}
          onChange={onChangeQuery}
          earliest={report?.earliest}
          note={report && progressEarliestNote(report.earliest)}
          hasGranularity
        />
        <ReportStatus isPending={studentQuery.isPending} error={studentQuery.error} />
        {report && !report.journalEnabled && <JournalOff />}
        {report && student && (
          <PrintableReport
            heading={student.username}
            printTitle={`${student.username} — ${report.start} – ${report.end}`}
            details={
              <div className="smarter-report-muted">
                <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
                {student.inOtherAccounts && (
                  <div>{gettext("Is in other accounts too: their requests in every account are counted here.")}</div>
                )}
              </div>
            }
          >
            <Profile report={report} />
            <StatSummary
              stats={[
                { value: formatCount(student.daysActive), label: gettext("Days active") },
                { value: formatCount(student.prompts), label: gettext("Prompts") },
                { value: formatCount(student.manifestsApplied), label: gettext("Manifests applied") },
                { value: formatCount(student.rejected), label: gettext("Rejected") },
                { value: formatCount(student.platformErrors), label: gettext("Platform errors") },
                { value: formatCount(student.llmclients), label: gettext("LLMClients") },
                { value: formatCount(student.llmclientsDeployed), label: gettext("Deployed") },
                { value: usageCostText(student.cost), label: gettext("Cost") },
              ]}
            />
            <ReportTables
              tables={[milestonesTable(report), failuresTable(report)]}
              resourceName={`student-${student.username}`}
              report={report}
            />
            <PeriodTrend
              periods={datedPeriods(report.periods, report.granularity)}
              granularity={report.granularity}
              metrics={studentMetrics()}
            />
            {/* on a row of its own: beside its many rows, the resources would be a tall, empty card. */}
            <ReportTables
              tables={[studentPeriodsTable(report)]}
              resourceName={`student-${student.username}`}
              report={report}
            />
            <ReportTables
              tables={[resourcesTable(report)]}
              resourceName={`student-${student.username}`}
              report={report}
            />
          </PrintableReport>
        )}
      </div>
    </div>
  );
}

export default StudentProgress;
