/**
 * ClassProgress React Component
 *
 * An account as a class: how many of its students have started, sent a prompt, and built and deployed an LLMClient;
 * one row per student, those who haven't started first; and the class's activity by day or week over a range, the last
 * 30 days at first, as a chart and a table. See smarter.apps.core.account.reports.progress in the Smarter backend.
 *
 * Which class may be read is the backend's decision: a superuser any account, an administrator their own, and anyone
 * else their own account, with only themselves in it. A superuser chooses the class (./ClassPicker), and may include
 * the accounts under it, e.g. when each student has an account of their own.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - shown (ClassChoice): The class, and whether the accounts under it are included.
 * - query (ProgressQuery): The range, its periods, and whether administrators are included.
 * - onChangeQuery ((query: ProgressQuery) => void): Changes them.
 * - onChoose ((choice: string | null) => void): Opens another class, or a student: see lib/progressChoice.
 */
import { formatCount, gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import {
  datedPeriods,
  NO_PRINT_CLASS,
  PeriodTrend,
  PrintableReport,
  RangeControls,
  ReportStatus,
  ReportTables,
  StatSummary,
} from "@smarter/common/reports";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId } from "react";

import type { ClassProgressReport } from "../contract.gen";
import { CLASS_PROGRESS_QUERY_KEY, fetchClassProgress, type ProgressQuery } from "../lib/api";
import { classMetrics, classPeriodsTable, progressEarliestNote, studentsTable } from "../lib/progress";
import { classChoice, studentChoice, type ClassChoice } from "../lib/progressChoice";
import { usageCostText } from "../lib/reports";

import { ClassPicker } from "./ClassPicker";
import { JournalOff } from "./JournalOff";

export interface ClassProgressProps {
  sessionContext: SessionContext;
  shown: ClassChoice;
  query: ProgressQuery;
  onChangeQuery: (query: ProgressQuery) => void;
  onChoose: (choice: string | null) => void;
}

interface CheckProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A labelled checkbox. */
function Check({ label, checked, onChange }: CheckProps) {
  const id = useId();
  return (
    <div className="form-check mb-2">
      <input
        id={id}
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label className="form-check-label" htmlFor={id}>
        {label}
      </label>
    </div>
  );
}

/** What the reader of the report needs to know: whom it lists, and what its words mean. */
function Notes({ report }: { report: ClassProgressReport }) {
  const days = { days: report.inactiveAfterDays };
  return (
    <div className="smarter-report-muted">
      <div>{interpolate(gettext("%(start)s to %(end)s"), { start: report.start, end: report.end })}</div>
      <div>
        {interpolate(
          gettext(
            "Active students sent a request in the last %(days)s days. Rejected requests were refused for what they " +
              "asked; platform errors aren't the student's mistake.",
          ),
          days,
        )}
      </div>
      <div>{gettext("Prompts that nobody signed in for, e.g. to a deployed LLMClient, aren't anyone's.")}</div>
      {report.students.some((student) => student.inOtherAccounts) && (
        <div>{gettext("* Is in other accounts too: their requests in every account are counted here.")}</div>
      )}
      {report.scope === "own" && <div>{gettext("You see only your own progress.")}</div>}
    </div>
  );
}

export function ClassProgress({ sessionContext, shown, query, onChangeQuery, onChoose }: ClassProgressProps) {
  const { accountId, includeChildren } = shown;
  const { granularity, start, end, includeAdministrators } = query;
  const queryClient = useSmarterQueryClient();
  const classQuery = useQuery(
    {
      queryKey: [CLASS_PROGRESS_QUERY_KEY, accountId, includeChildren, includeAdministrators, granularity, start, end],
      queryFn: ({ signal }) =>
        fetchClassProgress(sessionContext, { ...query, account: accountId, includeChildren }, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const report = classQuery.data;
  const name = report && (report.companyName || report.accountNumber);
  return (
    <div id="class-progress-report" className="smarter-reports">
      {report && report.scope !== "own" && (
        <div className={`row g-4 align-items-end ${NO_PRINT_CLASS}`}>
          {report.scope === "all" && (
            <ClassPicker
              sessionContext={sessionContext}
              shown={name ?? ""}
              onChoose={(id) => onChoose(classChoice({ accountId: id, includeChildren: false }))}
            />
          )}
          <div className="col-md-7">
            {report.childAccounts > 0 && (
              <Check
                label={interpolate(gettext("Include the accounts under it (%(count)s)"), {
                  count: report.childAccounts,
                })}
                checked={includeChildren}
                onChange={(checked) => onChoose(classChoice({ accountId: report.accountId, includeChildren: checked }))}
              />
            )}
            <Check
              label={gettext("Include administrators")}
              checked={includeAdministrators}
              onChange={(checked) => onChangeQuery({ ...query, includeAdministrators: checked })}
            />
          </div>
        </div>
      )}
      <RangeControls
        query={query}
        onChange={onChangeQuery}
        earliest={report?.earliest}
        note={report && progressEarliestNote(report.earliest)}
        hasGranularity
      />
      <ReportStatus isPending={classQuery.isPending} error={classQuery.error} />
      {report && !report.journalEnabled && <JournalOff />}
      {report && name && (
        <PrintableReport
          heading={interpolate(gettext("Class progress: %(name)s"), { name })}
          printTitle={`${name} — ${report.start} – ${report.end}`}
          details={<Notes report={report} />}
        >
          <StatSummary
            stats={[
              { value: formatCount(report.totals.students), label: gettext("Students") },
              { value: formatCount(report.totals.notStarted), label: gettext("Not started") },
              { value: formatCount(report.totals.active), label: gettext("Active") },
              { value: formatCount(report.totals.prompted), label: gettext("Sent a prompt") },
              { value: formatCount(report.totals.built), label: gettext("Built an LLMClient") },
              { value: formatCount(report.totals.deployed), label: gettext("Deployed an LLMClient") },
              { value: usageCostText(report.totals.cost), label: gettext("Cost") },
            ]}
          />
          {/* each on a row of its own: the students have many columns, and the periods many rows. */}
          <ReportTables
            tables={[studentsTable(report, (userProfileId) => onChoose(studentChoice(report, userProfileId)))]}
            resourceName={`class-${report.accountNumber || report.accountId}`}
            report={report}
          />
          <PeriodTrend
            periods={datedPeriods(report.periods, report.granularity)}
            granularity={report.granularity}
            metrics={classMetrics()}
          />
          <ReportTables
            tables={[classPeriodsTable(report)]}
            resourceName={`class-${report.accountNumber || report.accountId}`}
            report={report}
          />
        </PrintableReport>
      )}
    </div>
  );
}

export default ClassProgress;
