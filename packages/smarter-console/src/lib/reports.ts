/**
 * What the Reports page (routes/ReportsPage) reports on: the kinds of resources that have usage reports, the
 * Smarter cli, the guardrails, the LLM models, the LLMHosts, the accounts and their users; the sections and the search
 * of its gallery; and how it lists the resources of a kind.
 *
 * A kind of the resource usage reports (@smarter/common/reports' ResourceReports) lists its resources from its
 * summary, which names every resource of the kind that the user may read. Providers and Proxies have no summary:
 * their list api names them. The whole subjects, e.g. the cli, the guardrails and the users, have no resources to
 * choose: each one's reports are a package's own (@smarter/cli-reports, @smarter/guardrail-reports,
 * @smarter/provider-list, @smarter/llmhost-list and @smarter/account-reports), and most lead to a detail, e.g. a
 * guardrail's, a model's or a user's.
 */
import { getDjangoUrl, gettext, interpolate, type SessionContext } from "@smarter/common";
import { fetchSummary, type ResourceReportKind } from "@smarter/common/reports";

import type { ConsoleSession } from "@/contract.gen";
import { REPORTS_PATH } from "@/lib/const";

/** A subject's kind: a kind of the resource usage reports, a Provider, a Proxy, or a whole subject. */
export type SubjectKind = ResourceReportKind | "provider" | "proxy" | WholeSubjectKind;

/** The subjects that have no resources to choose. */
export type WholeSubjectKind =
  | "cli"
  | "guardrails"
  | "modelcosts"
  | "llmhosts"
  | "accounts"
  | "users"
  | "progress"
  | "budgets"
  | "credentials"
  | "latency"
  | "errors";

/** The whole subjects' kinds. */
const WHOLE_SUBJECTS: readonly SubjectKind[] = [
  "cli",
  "guardrails",
  "modelcosts",
  "llmhosts",
  "accounts",
  "users",
  "progress",
  "budgets",
  "credentials",
  "latency",
  "errors",
];

/** Whether a subject has no resources to choose, e.g. the cli or the users. */
export function isWholeSubject(kind: SubjectKind): kind is WholeSubjectKind {
  return WHOLE_SUBJECTS.includes(kind);
}

/** The sections of the page's gallery: what a user comes to find out. */
export type SubjectGroupKey = "costs" | "health" | "people" | "security" | "applications";

/** A section of the page's gallery. */
export interface SubjectGroup {
  key: SubjectGroupKey;
  /** Its name, e.g. "Costs". */
  label: string;
  /** The theme's color of its icons, as in the theme's bg-<color> and text-<color> classes. */
  color: "success" | "danger" | "info" | "warning" | "primary";
}

/** The gallery's sections, the most important first. A function, so that the labels are translated when the page renders. */
export function subjectGroups(): SubjectGroup[] {
  return [
    { key: "costs", label: gettext("Costs"), color: "success" },
    { key: "security", label: gettext("Security"), color: "warning" },
    { key: "applications", label: gettext("Applications and tools"), color: "primary" },
    { key: "people", label: gettext("People"), color: "info" },
    { key: "health", label: gettext("Health"), color: "danger" },
  ];
}

/** A kind of subject that the page offers. */
export interface Subject {
  kind: SubjectKind;
  /** Its name, e.g. "LLMClients". */
  label: string;
  /** The section of the gallery that it is in. */
  group: SubjectGroupKey;
  /** What its reports answer, as the question that a user would ask. */
  question: string;
  /** Other words that a user may search for it by, separated by spaces. */
  keywords: string;
  /** A Keenicons outline icon, e.g. "ki-dollar". */
  icon: string;
  /** Whether the session may see it: e.g. the Proxies only when they are enabled. */
  visible?: (session: ConsoleSession) => boolean;
}

/** The subjects, by section, as subjectGroups() orders them, and the most used of each first. A function, so that the labels are translated when the page renders. */
export function subjects(): Subject[] {
  return [
    {
      kind: "provider",
      label: gettext("Providers"),
      group: "costs",
      question: gettext("What does each LLM provider cost, and who uses it?"),
      keywords: gettext("vendor spend spending money tokens openai anthropic google"),
      icon: "ki-shop",
    },
    {
      kind: "proxy",
      label: gettext("Proxies"),
      group: "costs",
      question: gettext("Who sends requests through each Proxy, and what do they cost?"),
      keywords: gettext("passthrough vendor spend spending money tokens"),
      icon: "ki-data",
      visible: (session) => session.flags.proxy,
    },
    {
      kind: "modelcosts",
      label: gettext("Model costs"),
      group: "costs",
      question: gettext("What does each LLM model cost, and which have no price?"),
      keywords: gettext("spend spending price pricing money tokens expensive"),
      icon: "ki-dollar",
    },
    {
      kind: "budgets",
      label: gettext("Budgets"),
      group: "costs",
      question: gettext("Which budgets were overrun, and how often?"),
      keywords: gettext("spend spending limit overspent money cap"),
      icon: "ki-wallet",
    },
    {
      kind: "apikey",
      label: gettext("API Keys"),
      group: "security",
      question: gettext("What is each API key used for?"),
      keywords: gettext("token access authentication unused"),
      icon: "ki-key",
    },
    {
      kind: "guardrails",
      label: gettext("Guardrails"),
      group: "security",
      question: gettext("What did each guardrail catch, and what awaits review?"),
      keywords: gettext("moderation pii blocked redacted safety compliance event"),
      icon: "ki-shield-tick",
      visible: (session) => session.flags.guardrail,
    },
    {
      kind: "credentials",
      label: gettext("Credentials"),
      group: "security",
      question: gettext("Which Secrets and API keys expire soon, or aren't used?"),
      keywords: gettext("secret password expired expiry unused rotate"),
      icon: "ki-lock-2",
    },
    {
      kind: "llmclient",
      label: gettext("LLMClients"),
      group: "applications",
      question: gettext("How much is each LLMClient used?"),
      keywords: gettext("chatbot chat bot assistant application app agent"),
      icon: "ki-message-programming",
    },
    {
      kind: "llmtool",
      label: gettext("LLM Tools"),
      group: "applications",
      question: gettext("Which tools do the LLMs call?"),
      keywords: gettext("plugin plugins function sql api static"),
      icon: "ki-cube-2",
    },
    {
      kind: "cli",
      label: gettext("Smarter CLI"),
      group: "applications",
      question: gettext("Who runs which commands of the cli?"),
      keywords: gettext("command line terminal apply deploy manifest"),
      icon: "ki-screen",
    },
    {
      kind: "mcpclient",
      label: gettext("MCP Clients"),
      group: "applications",
      question: gettext("Which MCP servers are called, and how often?"),
      keywords: gettext("model context protocol server tool"),
      icon: "ki-abstract-26",
    },
    {
      kind: "customdomain",
      label: gettext("Custom Domains"),
      group: "applications",
      question: gettext("How much traffic does each Custom Domain serve?"),
      keywords: gettext("dns url website hostname"),
      icon: "ki-arrow-circle-right",
    },
    {
      kind: "extension",
      label: gettext("Extensions"),
      group: "applications",
      question: gettext("Which Extensions are called, and how often?"),
      keywords: gettext("plugin add-on python tool"),
      icon: "ki-element-plus",
    },
    {
      kind: "vectorsearch",
      label: gettext("Vectorsearches"),
      group: "applications",
      question: gettext("Which searches of your documents do the LLMs run?"),
      keywords: gettext("rag retrieval document documents embedding vector search"),
      icon: "ki-search-list",
      visible: (session) => session.flags.vectorsearch,
    },
    {
      kind: "vectorstore",
      label: gettext("Vectorstores"),
      group: "applications",
      question: gettext("Which document stores are searched, and how often?"),
      keywords: gettext("rag retrieval document documents embedding vector database"),
      icon: "ki-some-files",
      visible: (session) => session.flags.vectorstore,
    },
    {
      kind: "accounts",
      label: gettext("Accounts"),
      group: "people",
      question: gettext("How much did each account use this month?"),
      keywords: gettext("organization company department team tenant month"),
      icon: "ki-bank",
    },
    {
      kind: "users",
      label: gettext("Users"),
      group: "people",
      question: gettext("Who uses the platform, and how much?"),
      keywords: gettext("user person people member sign-in login activity"),
      icon: "ki-profile-user",
    },
    {
      kind: "progress",
      label: gettext("Class progress"),
      group: "people",
      question: gettext("What has each student done, and who hasn't started?"),
      keywords: gettext("student students instructor teacher course education"),
      icon: "ki-teacher",
    },
    {
      kind: "errors",
      label: gettext("Errors"),
      group: "health",
      question: gettext("Which requests failed, for whom, and why?"),
      keywords: gettext("failed failure failures problem broken status rejected"),
      icon: "ki-cross-circle",
    },
    {
      kind: "latency",
      label: gettext("Latency"),
      group: "health",
      question: gettext("How long do prompts and commands take?"),
      keywords: gettext("slow slowest speed performance time duration response"),
      icon: "ki-timer",
    },
    {
      kind: "llmhosts",
      label: gettext("LLMHosts"),
      group: "health",
      question: gettext("Which LLMHosts are running, and what do their nodes cost?"),
      keywords: gettext("gpu node server uptime self-hosted compute cost"),
      icon: "ki-technology-2",
      visible: (session) => session.flags.llmhost,
    },
  ];
}

/**
 * The subjects that a search finds: those whose name, question and keywords have, for every word of it, a word that
 * begins with it, in any case. An empty search finds them all.
 *
 * @param offered - The subjects to search.
 * @param search - What the user typed.
 * @returns The subjects found, in the same order.
 */
export function searchSubjects(offered: Subject[], search: string): Subject[] {
  const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
  return offered.filter((subject) => {
    const words = `${subject.label} ${subject.question} ${subject.keywords}`.toLowerCase().split(/[\s,?.]+/);
    return terms.every((term) => words.some((word) => word.startsWith(term)));
  });
}

/** The subjects that a session may see. */
export function visibleSubjects(session: ConsoleSession): Subject[] {
  return subjects().filter((subject) => !subject.visible || subject.visible(session));
}

/**
 * The page's address for a subject, or for one resource of it.
 *
 * @param kind - The subject's kind.
 * @param id - The resource's id, or null for none.
 * @returns The address, e.g. /dashboard/reports?kind=llmclient&id=12.
 */
export function subjectUrl(kind: SubjectKind, id: string | null = null): string {
  const params = new URLSearchParams({ kind });
  if (id) params.set("id", id);
  return `${REPORTS_PATH}?${params}`;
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
