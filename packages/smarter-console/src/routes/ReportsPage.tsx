/**
 * /dashboard/reports: every usage report in one place. The user chooses what to report on, a kind of resource or the
 * Smarter cli (see lib/reports), then one resource of the kind, and the page shows that resource's reports, the same
 * as its Reports tab: @smarter/common/reports' ResourceReports, @smarter/provider-list's ProviderReports,
 * @smarter/proxy-list's ProxyReports, or @smarter/cli-reports' CliUsageReports. Without a resource, a kind of the
 * resource usage reports shows its summary: every resource of the kind that the user may read, with its usage.
 *
 * The choice is the page's query string, ?kind=<kind>&id=<resource id>, so that a report can be linked to, and the
 * browser's back button returns to the previous one. What the user may see is each api's decision. See
 * smarter.apps.dashboard.views.reports.
 */
import { CliUsageReports } from "@smarter/cli-reports";
import { gettext, interpolate, WorkbenchHelp, type SessionContext } from "@smarter/common";
import { ResourceReports, ResourceSummary } from "@smarter/common/reports";
import { ProviderReports } from "@smarter/provider-list";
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
  SUBJECT_RESOURCES_QUERY_KEY,
  visibleSubjects,
  type Subject,
  type SubjectKind,
} from "@/lib/reports";
import { useConsoleSession } from "@/session/context";

export const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/costs-and-auditing/usage-reports.html";

const HELP_TEXT = gettext(
  "Every usage report in one place. Choose what to report on, then a resource, to see its reports: its requests, " +
    "calls, tokens and cost over a range, by user, API key, account, model and more. Without a resource, a kind " +
    "shows its summary: every resource of the kind that you may read, with its usage.",
);

interface SubjectReportsProps {
  sessionContext: SessionContext;
  kind: SubjectKind;
  /** The chosen resource's id, or null for none. */
  resourceId: string | null;
  /** The kind's name, for its summary's title. */
  label: string;
}

/** The reports of the chosen subject, a kind's summary, or a prompt to choose a resource. */
function SubjectReports({ sessionContext, kind, resourceId, label }: SubjectReportsProps) {
  if (kind === "cli") return <CliUsageReports sessionContext={sessionContext} />;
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
  const kind = subject.kind as Exclude<SubjectKind, "cli">;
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

interface ReportsProps {
  session: ConsoleSession;
}

/** The page, for a signed-in session. */
function Reports({ session }: ReportsProps) {
  const [params, setParams] = useSearchParams();
  const offered = visibleSubjects(session);
  const kindParam = params.get("kind");
  const subject = offered.find((candidate) => isSubjectKind(kindParam) && candidate.kind === kindParam) ?? null;
  const resourceId = subject && subject.kind !== "cli" ? params.get("id") : null;
  const apiUrl = subject?.kind === "cli" ? CLI_REPORTS_API_URL : "/api/web/";
  const sessionContext = useMemo(() => djangoSessionContext(session, apiUrl), [session, apiUrl]);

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
        {subject && subject.kind !== "cli" && (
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
          key={`${subject.kind}-${resourceId ?? ""}`}
          sessionContext={sessionContext}
          kind={subject.kind}
          resourceId={resourceId}
          label={subject.label}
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
