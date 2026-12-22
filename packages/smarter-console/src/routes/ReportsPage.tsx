/**
 * /dashboard/reports: every usage report in one place. Without a choice, the page is a gallery (ReportGallery) of what
 * the user may report on (see lib/reports), each a link with the question that it answers, in sections, with a search.
 * A chosen subject has a header (ReportHeader), with the other reports of its section, and, for a kind of resource, a
 * menu of its resources. The page shows the chosen resource's reports, the same as its Reports tab:
 * @smarter/common/reports' ResourceReports, @smarter/provider-list's ProviderReports,
 * @smarter/proxy-list's ProxyReports, or @smarter/cli-reports' CliUsageReports. Without a resource, a kind of the
 * resource usage reports shows its summary: every resource of the kind that the user may read, with its usage, whose
 * names open their reports. Providers and Proxies have no summary: the page shows their names to choose from. The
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
 * smarter.apps.backoffice.dashboard.views.reports.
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
import { gettext, interpolate, SkeletonChart, type SessionContext } from "@smarter/common";
import { ResourceReports, ResourceSummary } from "@smarter/common/reports";
import { GuardrailReports } from "@smarter/guardrail-reports";
import { LLMHostReports } from "@smarter/llmhost-list";
import { ModelCostReports, ProviderReports } from "@smarter/provider-list";
import { ProxyReports } from "@smarter/proxy-list";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { ReportGallery } from "@/components/ReportGallery";
import { ReportHeader } from "@/components/ReportHeader";
import "@/components/ReportGallery.css";
import type { ConsoleSession } from "@/contract.gen";
import { CLI_REPORTS_API_URL } from "@/lib/const";
import { djangoSessionContext } from "@/lib/djangoSession";
import {
  fetchSubjectResources,
  isResourceKind,
  isSubjectKind,
  isWholeSubject,
  subjectUrl,
  SUBJECT_RESOURCES_QUERY_KEY,
  visibleSubjects,
  type Subject,
  type SubjectKind,
  type WholeSubjectKind,
} from "@/lib/reports";
import { useConsoleSession } from "@/session/context";

export const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/costs-and-auditing/usage-reports.html";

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

/** The height of the skeleton of a kind's names, in pixels: about two rows of them. */
const NAMES_SKELETON_HEIGHT = 120;

/** A subject that has resources to choose. */
type ChoiceKind = Exclude<SubjectKind, WholeSubjectKind>;

/** The resources of a kind, which the page's menu and its names share. */
function useSubjectResources(sessionContext: SessionContext, kind: ChoiceKind) {
  return useQuery({
    queryKey: [SUBJECT_RESOURCES_QUERY_KEY, kind],
    queryFn: ({ signal }) => fetchSubjectResources(sessionContext, kind, signal),
  });
}

interface ResourceNamesProps {
  sessionContext: SessionContext;
  kind: ChoiceKind;
  onChoose: (resourceId: string) => void;
}

/** The names of a kind's resources, each of which opens its reports, for a kind without a summary. */
function ResourceNames({ sessionContext, kind, onChoose }: ResourceNamesProps) {
  const query = useSubjectResources(sessionContext, kind);
  if (query.isError) {
    return (
      <div className="alert alert-danger py-2" role="alert">
        {query.error.message}
      </div>
    );
  }
  if (query.isPending) return <SkeletonChart height={NAMES_SKELETON_HEIGHT} />;
  if (query.data.length === 0) return <p className="text-gray-700">{gettext("You have none of these resources.")}</p>;
  return (
    <>
      <p className="text-gray-700">{gettext("Choose one to see its reports.")}</p>
      <div className="report-gallery-cards">
        {query.data.map((resource) => (
          <button
            key={resource.id}
            type="button"
            className="report-gallery-card fs-6 fw-semibold text-gray-900 text-start text-break"
            onClick={() => onChoose(resource.id)}
          >
            {resource.name}
          </button>
        ))}
      </div>
    </>
  );
}

/** The reports of the chosen subject, a kind's summary, or its resources to choose from. */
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
      return <ResourceSummary sessionContext={sessionContext} kind={kind} title={title} onSelectResource={onChoose} />;
    }
    return <ResourceNames sessionContext={sessionContext} kind={kind} onChoose={onChoose} />;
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

/**
 * The menu of a kind's resources, with "all" first: the kind's summary, or, without one, its names. It isn't shown
 * beside the names, which are the same choice.
 */
function ResourceChoice({ sessionContext, subject, resourceId, onChange }: ResourceChoiceProps) {
  const kind = subject.kind as ChoiceKind;
  const query = useSubjectResources(sessionContext, kind);
  const noneLabel = isResourceKind(kind) ? gettext("All (summary)") : gettext("All");
  const resources = query.data ?? [];
  // a resource of a link that isn't listed, e.g. one that the list's first page doesn't reach, is still offered.
  const isListed = resourceId === null || resources.some((resource) => resource.id === resourceId);
  return (
    <div className="report-gallery-control mb-6">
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
  const [params] = useSearchParams();
  const navigate = useNavigate();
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

  const hasMenu =
    subject !== null && !isWholeSubject(subject.kind) && (isResourceKind(subject.kind) || resourceId !== null);

  function choose(kind: SubjectKind, id: string | null) {
    void navigate(subjectUrl(kind, id));
  }

  return (
    <section className="mt-5 mb-5 container" id="reports">
      {subject === null ? (
        <>
          <header className="d-flex flex-wrap align-items-baseline justify-content-between gap-3 mb-5">
            <h2 className="fs-1 fw-bold text-gray-900 mb-0">{gettext("Reports")}</h2>
            <a href={DOCS_URL} target="_blank" rel="noopener noreferrer" className="fs-7 fw-semibold">
              {gettext("View documentation ↗")}
            </a>
          </header>
          <ReportGallery offered={offered} />
        </>
      ) : (
        <>
          <ReportHeader subject={subject} offered={offered} />
          {hasMenu && (
            <ResourceChoice
              key={subject.kind}
              sessionContext={sessionContext}
              subject={subject}
              resourceId={resourceId}
              onChange={(id) => choose(subject.kind, id)}
            />
          )}
          <SubjectReports
            key={reportsKey}
            sessionContext={sessionContext}
            kind={subject.kind}
            resourceId={resourceId}
            label={subject.label}
            onChoose={(id) => choose(subject.kind, id)}
            onSelectUser={(userProfileId) => choose("users", String(userProfileId))}
          />
        </>
      )}
    </section>
  );
}

export function ReportsPage() {
  const { session } = useConsoleSession();
  if (!session) return null;
  return <Reports session={session} />;
}
