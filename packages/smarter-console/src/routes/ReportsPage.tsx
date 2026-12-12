/**
 * /dashboard/reports: every usage report in one place. The user chooses what to report on, a kind of resource or the
 * Smarter cli (see lib/reports), then one resource of the kind, and the page shows that resource's reports, the same
 * as its Reports tab: @smarter/common/reports' ResourceReports, @smarter/provider-list's ProviderReports,
 * @smarter/proxy-list's ProxyReports, or @smarter/cli-reports' CliUsageReports. Without a resource, a kind of the
 * resource usage reports shows its summary: every resource of the kind that the user may read, with its usage. The
 * Accounts and Users subjects are @smarter/account-reports': the account summary, and the user list, banded by
 * account, whose usernames open a user's detail (?kind=users&id=<user profile id>). The Guardrails subject is
 * @smarter/guardrail-reports': what each guardrail caught, a guardrail's detail (?kind=guardrails&id=<guardrail id>),
 * and the events that await review (?kind=guardrails&id=awaiting). The Class progress subject is
 * @smarter/account-reports' too: an account as a class, and a student's progress
 * (?kind=progress&id=class-<account id>-student-<user profile id>). So are the Budgets, and one budget's past billing
 * periods (?kind=budgets&id=<constraint id>), and the Credentials, whose owners open in the Users subject, the Latency:
 * how long requests took, and the Errors: those that failed, and why. The Model
 * costs subject is @smarter/provider-list's: what each model cost, and one model
 * (?kind=modelcosts&id=<provider id>-<model>). The LLMHosts subject is @smarter/llmhost-list's.
 *
 * The choice is the page's query string, ?kind=<kind>&id=<resource id>, so that a report can be linked to, and the
 * browser's back button returns to the previous one. What the user may see is each api's decision. See
 * smarter.apps.dashboard.views.reports.
 */
import {
  AccountReports,
  AccountsReports,
  BudgetReports,
  ClassProgressReports,
  CredentialsReports,
  ErrorReports,
  LatencyReports,
} from "@smarter/account-reports";
import { CliUsageReports } from "@smarter/cli-reports";
import { gettext, interpolate, WorkbenchHelp, type SessionContext } from "@smarter/common";
import { ResourceReports, ResourceSummary } from "@smarter/common/reports";
import { GuardrailReports } from "@smarter/guardrail-reports";
import { LLMHostReports } from "@smarter/llmhost-list";
import { ModelCostReports, ProviderReports } from "@smarter/provider-list";
import { ProxyReports } from "@smarter/proxy-list";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSearchParams } from "react-router";

import type { ConsoleSession } from "@/contract.gen";
import { CLI_REPORTS_API_URL } from "@/lib/const";
import { djangoSessionContext } from "@/lib/djangoSession";
import {
  fetchSubjectResources,
  isResourceKind,
  isSubjectKind,
  isWholeSubject,
  SUBJECT_RESOURCES_QUERY_KEY,
  visibleSubjects,
  type Subject,
  type SubjectKind,
  type WholeSubjectKind,
} from "@/lib/reports";
import { useConsoleSession } from "@/session/context";

export const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/costs-and-auditing/usage-reports.html";

const HELP_TEXT = gettext(
  "Every usage report in one place. Choose what to report on, then a resource, to see its reports: its requests, " +
    "calls, tokens and cost over a range, by user, API key, account, model and more. Without a resource, a kind " +
    "shows its summary: every resource of the kind that you may read, with its usage. Guardrails shows what each " +
    "guardrail caught, and what awaits review. Model costs compares what the LLM models cost, and finds those without " +
    "a price. LLMHosts shows what is running, and what its nodes cost. Accounts summarizes each account's users and usage in a month, and leads to each one's detail; Users lists the users by account, and " +
    "leads to each one's detail. Class progress shows what each student of an account did, and who hasn't started. Budgets shows which budgets " +
    "were overrun, and how often, and Credentials which Secrets and API keys expire or aren't used. Latency shows how " +
    "long prompts and commands take, and the slowest of them, and Errors which requests failed, and why.",
);

interface SubjectReportsProps {
  sessionContext: SessionContext;
  kind: SubjectKind;
  /** The chosen resource's id, or null for none. */
  resourceId: string | null;
  /** The kind's name, for its summary's title. */
  label: string;
  /** Chooses a resource of the subject, e.g. a user of the user list, or null for none. */
  onChoose: (resourceId: string | null) => void;
  /** Opens a user's detail, in the Users subject. */
  onSelectUser: (userProfileId: number) => void;
}

/** The reports of the chosen subject, a kind's summary, or a prompt to choose a resource. */
function SubjectReports({ sessionContext, kind, resourceId, label, onChoose, onSelectUser }: SubjectReportsProps) {
  if (kind === "cli") return <CliUsageReports sessionContext={sessionContext} />;
  if (kind === "guardrails") {
    return <GuardrailReports sessionContext={sessionContext} choice={resourceId} onChoose={onChoose} />;
  }
  if (kind === "accounts") {
    const accountId = resourceId === null ? null : Number(resourceId);
    return (
      <AccountsReports
        sessionContext={sessionContext}
        accountId={accountId}
        onSelectAccount={(id) => onChoose(id === null ? null : String(id))}
      />
    );
  }
  if (kind === "users") {
    const userProfileId = resourceId === null ? null : Number(resourceId);
    return (
      <AccountReports
        sessionContext={sessionContext}
        userProfileId={userProfileId}
        onSelectUser={(id) => onChoose(id === null ? null : String(id))}
      />
    );
  }
  if (kind === "progress") {
    return <ClassProgressReports sessionContext={sessionContext} choice={resourceId} onChoose={onChoose} />;
  }
  if (kind === "budgets") {
    return <BudgetReports sessionContext={sessionContext} choice={resourceId} onChoose={onChoose} />;
  }
  if (kind === "credentials") return <CredentialsReports sessionContext={sessionContext} onSelectUser={onSelectUser} />;
  if (kind === "latency") return <LatencyReports sessionContext={sessionContext} />;
  if (kind === "errors") return <ErrorReports sessionContext={sessionContext} onSelectUser={onSelectUser} />;
  if (kind === "modelcosts") {
    return <ModelCostReports sessionContext={sessionContext} choice={resourceId} onChoose={onChoose} />;
  }
  if (kind === "llmhosts") return <LLMHostReports sessionContext={sessionContext} />;
  if (resourceId === null) {
    if (isResourceKind(kind)) {
      const title = interpolate(gettext("%(kind)s usage"), { kind: label });
      return <ResourceSummary sessionContext={sessionContext} kind={kind} title={title} />;
    }
    return <p className="text-muted">{gettext("Choose a resource to see its reports.")}</p>;
  }
  if (kind === "provider") return <ProviderReports sessionContext={sessionContext} providerId={Number(resourceId)} />;
  if (kind === "proxy") return <ProxyReports sessionContext={sessionContext} proxyId={Number(resourceId)} />;
  return <ResourceReports sessionContext={sessionContext} kind={kind} resourceId={resourceId} />;
}

interface ResourceChoiceProps {
  sessionContext: SessionContext;
  subject: Subject;
  resourceId: string | null;
  onChange: (resourceId: string | null) => void;
}

/** The menu of a kind's resources, with "all" first: the kind's summary, or, without one, no resource yet. */
function ResourceChoice({ sessionContext, subject, resourceId, onChange }: ResourceChoiceProps) {
  const kind = subject.kind as Exclude<SubjectKind, WholeSubjectKind>;
  const query = useQuery({
    queryKey: [SUBJECT_RESOURCES_QUERY_KEY, kind],
    queryFn: ({ signal }) => fetchSubjectResources(sessionContext, kind, signal),
  });
  const noneLabel = isResourceKind(kind) ? gettext("All (summary)") : gettext("Choose…");
  const resources = query.data ?? [];
  // a resource of a link that isn't listed, e.g. one that the list's first page doesn't reach, is still offered.
  const isListed = resourceId === null || resources.some((resource) => resource.id === resourceId);
  return (
    <div className="col-md-5">
      <label className="form-label" htmlFor="reports-resource">
        {gettext("Resource")}
      </label>
      <select
        id="reports-resource"
        className="form-select"
        value={resourceId ?? ""}
        disabled={query.isPending}
        onChange={(event) => onChange(event.target.value || null)}
      >
        <option value="">{query.isPending ? gettext("Loading…") : noneLabel}</option>
        {resources.map((resource) => (
          <option key={resource.id} value={resource.id}>
            {resource.name}
          </option>
        ))}
        {!isListed && <option value={resourceId}>{resourceId}</option>}
      </select>
      {query.isError && (
        <div className="form-text text-danger" role="alert">
          {query.error.message}
        </div>
      )}
    </div>
  );
}

/** The subjects whose reports stay mounted when their choice changes. */
const KEPT_MOUNTED: readonly SubjectKind[] = ["progress", "modelcosts", "budgets"];

interface ReportsProps {
  session: ConsoleSession;
}

/** The page, for a signed-in session. */
function Reports({ session }: ReportsProps) {
  const [params, setParams] = useSearchParams();
  const offered = visibleSubjects(session);
  const kindParam = params.get("kind");
  const subject = offered.find((candidate) => isSubjectKind(kindParam) && candidate.kind === kindParam) ?? null;
  const takesId = subject !== null && subject.kind !== "cli";
  const resourceId = takesId ? params.get("id") : null;
  const apiUrl = subject?.kind === "cli" ? CLI_REPORTS_API_URL : "/api/web/";
  const sessionContext = useMemo(() => djangoSessionContext(session, apiUrl), [session, apiUrl]);

  // the class progress and the model costs keep their range from a list to one of its rows and back, and the budgets
  // their answer, so they aren't mounted anew for each.
  const isKeptMounted = subject !== null && KEPT_MOUNTED.includes(subject.kind);
  const reportsKey = isKeptMounted ? subject.kind : `${subject?.kind}-${resourceId ?? ""}`;

  function choose(kind: SubjectKind | null, id: string | null) {
    const next = new URLSearchParams();
    if (kind) next.set("kind", kind);
    if (kind && id) next.set("id", id);
    setParams(next);
  }

  return (
    <section className="mt-5 mb-5 container" id="reports">
      <WorkbenchHelp title={gettext("Reports")} icon="ki-chart-simple" docsUrl={DOCS_URL} helpText={HELP_TEXT} />
      <div className="row g-4 mb-6">
        <div className="col-md-4">
          <label className="form-label" htmlFor="reports-subject">
            {gettext("Report on")}
          </label>
          <select
            id="reports-subject"
            className="form-select"
            value={subject?.kind ?? ""}
            onChange={(event) => choose(isSubjectKind(event.target.value) ? event.target.value : null, null)}
          >
            <option value="">{gettext("Choose…")}</option>
            {offered.map((candidate) => (
              <option key={candidate.kind} value={candidate.kind}>
                {candidate.label}
              </option>
            ))}
          </select>
        </div>
        {subject && !isWholeSubject(subject.kind) && (
          <ResourceChoice
            key={subject.kind}
            sessionContext={sessionContext}
            subject={subject}
            resourceId={resourceId}
            onChange={(id) => choose(subject.kind, id)}
          />
        )}
      </div>
      {subject ? (
        <SubjectReports
          key={reportsKey}
          sessionContext={sessionContext}
          kind={subject.kind}
          resourceId={resourceId}
          label={subject.label}
          onChoose={(id) => choose(subject.kind, id)}
          onSelectUser={(userProfileId) => choose("users", String(userProfileId))}
        />
      ) : (
        <p className="text-muted">{gettext("Choose what to report on.")}</p>
      )}
    </section>
  );
}

export function ReportsPage() {
  const { session } = useConsoleSession();
  if (!session) return null;
  return <Reports session={session} />;
}
