/**
 * What the Reports page (routes/ReportsPage) reports on: the kinds of resources that have usage reports, the
 * Smarter cli, the guardrails, the accounts and the users, and how it lists the resources of a kind.
 *
 * A kind of the resource usage reports (@smarter/common/reports' ResourceReports) lists its resources from its
 * summary, which names every resource of the kind that the user may read. Providers and Proxies have no summary:
 * their list api names them. The cli, the guardrails, the accounts and the users have no resources to choose: each is
 * one subject, whose reports are a package's own (@smarter/cli-reports, @smarter/guardrail-reports and
 * @smarter/account-reports), and lead to a guardrail's, an account's or a user's detail. So is the class progress,
 * @smarter/account-reports' too, which leads to a student's.
 */
import { getDjangoUrl, gettext, interpolate, type SessionContext } from "@smarter/common";
import { fetchSummary, type ResourceReportKind } from "@smarter/common/reports";

import type { ConsoleSession } from "@/contract.gen";

/** A subject's kind: a kind of the resource usage reports, a Provider, a Proxy, or a whole subject. */
export type SubjectKind = ResourceReportKind | "provider" | "proxy" | WholeSubjectKind;

/** The subjects that have no resources to choose. */
export type WholeSubjectKind = "cli" | "guardrails" | "accounts" | "users" | "progress";

/** The whole subjects' kinds. */
const WHOLE_SUBJECTS: readonly SubjectKind[] = ["cli", "guardrails", "accounts", "users", "progress"];

/** Whether a subject has no resources to choose: the cli, the guardrails, the accounts, the users and the classes. */
export function isWholeSubject(kind: SubjectKind): kind is WholeSubjectKind {
  return WHOLE_SUBJECTS.includes(kind);
}

/** A kind of subject that the page offers. */
export interface Subject {
  kind: SubjectKind;
  /** Its name in the menu, e.g. "LLMClients". */
  label: string;
  /** Whether the session may see it: e.g. the Proxies only when they are enabled. */
  visible?: (session: ConsoleSession) => boolean;
}

/** The subjects, in the menu's order. A function, so that the labels are translated when the page renders. */
export function subjects(): Subject[] {
  return [
    { kind: "llmclient", label: gettext("LLMClients") },
    { kind: "apikey", label: gettext("API Keys") },
    { kind: "customdomain", label: gettext("Custom Domains") },
    { kind: "llmtool", label: gettext("LLM Tools") },
    { kind: "extension", label: gettext("Extensions") },
    { kind: "mcpclient", label: gettext("MCP Clients") },
    { kind: "provider", label: gettext("Providers") },
    { kind: "proxy", label: gettext("Proxies"), visible: (session) => session.flags.proxy },
    { kind: "guardrails", label: gettext("Guardrails"), visible: (session) => session.flags.guardrail },
    { kind: "cli", label: gettext("Smarter CLI") },
    { kind: "accounts", label: gettext("Accounts") },
    { kind: "users", label: gettext("Users") },
    { kind: "progress", label: gettext("Class progress") },
  ];
}

/** The subjects that a session may see. */
export function visibleSubjects(session: ConsoleSession): Subject[] {
  return subjects().filter((subject) => !subject.visible || subject.visible(session));
}

/** Whether a string, e.g. the page's query string's, is a subject's kind. */
export function isSubjectKind(value: string | null): value is SubjectKind {
  return subjects().some((subject) => subject.kind === value);
}

/** Whether a kind's reports are the resource usage reports, which have a summary of the kind. */
export function isResourceKind(kind: SubjectKind): kind is ResourceReportKind {
  return kind !== "provider" && kind !== "proxy" && !isWholeSubject(kind);
}

/** The list api of the kinds that have no summary. */
export const LIST_API_URLS: Record<"provider" | "proxy", string> = {
  provider: "/api/web/provider/listview/",
  proxy: "/api/web/proxy/listview/",
};

/** The most resources that a list api returns in a page: smarter.lib.django.pagination.MAX_PAGE_SIZE. */
export const MAX_PAGE_SIZE = 100;

/** A resource that the page offers: its id in its reports' urls, and its name. */
export interface SubjectResource {
  id: string;
  name: string;
}

/** The first key of the page's queries of a kind's resources. */
export const SUBJECT_RESOURCES_QUERY_KEY = "smarter-report-subjects";

/** A list api's object, of which the page reads its id and name. */
interface ListObject {
  id?: unknown;
  name?: unknown;
}

/**
 * Fetches the resources of a kind that the user may read, by name.
 *
 * @param sessionContext - The session, whose cookie authenticates the request.
 * @param kind - The kind: not a whole subject, which has none.
 * @param signal - Aborts the request.
 * @returns The resources, in alphabetical order.
 * @throws Error if the api fails.
 */
export async function fetchSubjectResources(
  sessionContext: SessionContext,
  kind: Exclude<SubjectKind, WholeSubjectKind>,
  signal?: AbortSignal,
): Promise<SubjectResource[]> {
  let resources: SubjectResource[];
  if (isResourceKind(kind)) {
    const summary = await fetchSummary(sessionContext, kind, {}, signal);
    resources = summary.resources.map((row) => ({ id: row.resourceId, name: row.name }));
  } else {
    const url = `${LIST_API_URLS[kind]}?page_size=${MAX_PAGE_SIZE}&ordering=name`;
    const response = await getDjangoUrl(sessionContext, url, signal);
    if (!response.ok) {
      throw new Error(interpolate(gettext("Failed to list the resources: %(status)s"), { status: response.status }));
    }
    const data = (await response.json()) as { objects?: ListObject[] };
    resources = [];
    for (const object of data.objects ?? []) {
      if (typeof object.id !== "number" || typeof object.name !== "string") continue;
      resources.push({ id: String(object.id), name: object.name });
    }
  }
  return resources.sort((a, b) => a.name.localeCompare(b.name));
}
