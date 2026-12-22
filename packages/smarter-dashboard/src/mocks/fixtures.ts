/**
 * Example data for this package's stories and tests: what the Django dashboard api returns.
 * See smarter.apps.backoffice.dashboard.views.views.api.
 */
import type { SessionContext } from "@smarter/common";

import type { BudgetSeries, BudgetStatus, ChartedBudget } from "../components/BudgetVsActual/types";
import type { GlobalSearchResponse } from "../components/GlobalSearch/Component";
import type { ActivityData } from "../components/RecentActivity/Component";
import type { JournalEntry } from "../components/RecentActivity/EntryDetail";
import type { BlogPostsResponse } from "../components/BlogPosts/Component";
import type { DrawnDoodlesResponse } from "../components/NewestDoodles/Component";
import type { SlackActivityResponse } from "../components/SlackActivity/Component";
import type { TokenUsageSeries } from "../components/TokenUsage/types";
import type { AppContextInterface } from "../Types";

export const sessionContext: SessionContext = {
  ApiUrl: "/api/web/dashboard/",
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/dashboard",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

export const appContext: AppContextInterface = {
  sessionContext,
  myResourcesApiUrl: "/api/web/dashboard/my-resources/",
  serviceHealthApiUrl: "/api/web/dashboard/service-health/",
  chargesApiUrl: "/api/web/dashboard/charges/",
  budgetsApiUrl: "/api/web/dashboard/budgets/",
  activityApiUrl: "/api/web/dashboard/activity/",
  newestDoodlesApiUrl: "/api/web/dashboard/doodles/",
  blogPostsApiUrl: "/api/web/dashboard/blog-posts/",
  blogAnnouncementsApiUrl: "/api/web/dashboard/announcements/",
  slackActivityApiUrl: "/api/web/dashboard/slack-activity/",
  gettingStartedApiUrl: "/api/web/dashboard/getting-started/",
  quickActionsApiUrl: "/api/web/dashboard/quick-actions/",
  globalSearchApiUrl: "/api/web/dashboard/search/",
};

/** The global search's response to "tag:production", in two lists. */
export const globalSearchResponse: GlobalSearchResponse = {
  query: "production",
  mode: "tag",
  error: "",
  count: 7,
  groups: [
    {
      label: "Guardrails",
      count: 6,
      url: "/guardrail/?tag=production",
      results: [1, 2, 3, 4, 5].map((n) => ({
        name: `guardrail_${n}`,
        description: `Guardrail ${n}`,
        url: `/guardrail/guardrails/r${n}x/`,
      })),
    },
    {
      label: "Secrets",
      count: 1,
      url: "/secret/?tag=production",
      results: [{ name: "openai_api_key", description: "", url: "/secret/secrets/r9x/" }],
    },
  ],
};

/** The global search's response to an invalid annotation selector requirement. */
export const globalSearchErrorResponse: GlobalSearchResponse = {
  query: "Bad Key=x",
  mode: "annotation",
  error: "Annotation key 'Bad Key' has an invalid name segment 'Bad Key'.",
  count: 0,
  groups: [],
};

export const myResources = {
  pending_deployments: 2,
  pending_deployments_url: "/workbench/?filter=pending",
  llmclients_qty: 5,
  llmclients_url: "/workbench/",
  plugins_qty: 7,
  plugins_url: "/llm-tools/",
  mcpclients_qty: 3,
  mcpclients_url: "/mcpclient/",
  providers_qty: 4,
  providers_url: "/provider/",
  guardrails_qty: 2,
  guardrails_url: "/guardrail/",
  secrets_qty: 6,
  secrets_url: "/secret/",
  vectorstores_qty: 1,
  vectorstores_url: "/vectorstore/" as string | null,
  custom_domains_qty: 0,
  custom_domains_url: "/customdomain/",
  llmhosts_qty: 0,
  llmhosts_url: "/llmhost/",
  extensions_qty: 3,
  extensions_url: "https://docs.smarter.sh/smarter-platform/extensions.html",
};

export const serviceHealth = {
  linux_distribution: "Debian GNU/Linux 13",
  smarter_version: "0.18.0",
  django_version: "6.0.8",
  python_version: "3.14.0",
  pydantic_version: "2.13.5",
  drf_version: "3.16.1",
  repository_url: "https://github.com/smarter-sh/smarter",
  health_checks: [
    { name: "Database", healthy: true },
    { name: "Cache", healthy: true },
    { name: "Task Broker", healthy: true },
    { name: "Workers", healthy: false },
  ],
  health_score: 75,
};

export const quickActions = [
  {
    name: "Prompt Workbench",
    description: "Chat with and edit your LLM Clients",
    icon: "ki-message-programming",
    url: "/workbench/",
  },
  { name: "Plugins", description: "Tools and data for your LLM Clients", icon: "ki-cube-2", url: "/llm-tools/" },
  { name: "Guardrails", description: "Screen prompts and responses", icon: "ki-shield-tick", url: "/guardrail/" },
  { name: "Secrets", description: "Encrypted credentials", icon: "ki-lock", url: "/secret/" },
  { name: "Budgets", description: "Spending limits", icon: "ki-dollar", url: "/budget/" },
  { name: "Apply Manifest", description: "Drop in a YAML manifest", icon: "ki-file-up", url: "/dashboard/dropzone/" },
  { name: "API Reference", description: "This platform's OpenAPI document", icon: "ki-code", url: "/docs/openapi/" },
  { name: "Documentation", description: "docs.smarter.sh", icon: "ki-book-open", url: "https://docs.smarter.sh/" },
];

export const gettingStarted = {
  steps: [
    { name: "Create an API key", description: "For the smarter CLI.", done: true, url: "/authtoken/" },
    { name: "Apply a manifest", description: "Create your first LLMClient.", done: false, url: "/workbench/" },
    { name: "Deploy it", description: "Serve it on its own url.", done: false, url: "/workbench/" },
  ],
};

/** A staff user's first page of their account's activity, of three: a prompt, a passthrough and two commands. */
export const activity: ActivityData = {
  journal_enabled: true,
  scope: "account",
  items: [
    {
      key: "journal-entry-1",
      created_at: "2026-06-15T12:30:00Z",
      user: "admin",
      thing: "LLMClient",
      command: "prompt",
      status_code: 200,
      message: null,
      total_tokens: 1053,
    },
    {
      key: "journal-entry-2",
      created_at: "2026-06-15T12:15:00Z",
      user: "student",
      thing: "Proxy",
      command: "passthrough",
      status_code: 200,
      message: null,
      total_tokens: 1714,
    },
    {
      key: "journal-entry-3",
      created_at: "2026-06-15T12:00:00Z",
      user: "admin",
      thing: "LLMClient",
      command: "apply",
      status_code: 200,
      message: "LLMClient stackademy applied successfully",
      total_tokens: null,
    },
    {
      key: "journal-entry-4",
      created_at: "2026-06-15T11:00:00Z",
      user: "student",
      thing: "Plugin",
      command: "delete",
      status_code: 404,
      message: "Not found",
      total_tokens: null,
    },
  ],
  pagination: { page: 1, pageSize: 10, numPages: 3, count: 24 },
};

/** The first activity item's journal entry, a prompt, with its documents. */
export const journalEntry: JournalEntry = {
  key: "journal-entry-1",
  createdAt: "2026-06-15T12:30:00Z",
  user: "admin",
  thing: "LLMClient",
  command: "prompt",
  statusCode: 200,
  request: { body: { session_key: "********", messages: [{ role: "user", content: "Hello" }] } },
  response: { data: { completion: { model: "test-model", usage: { total_tokens: 1053 } } } },
};

/** The newest doodles that the Smarter Doodle Artist drew: one whose caption links to a page, and one without a link. */
export const newestDoodles: DrawnDoodlesResponse = {
  doodles: [
    {
      date: "2026-11-19",
      region: "mx",
      regionName: "Mexico",
      theme: "ai-2026-11-19-mx-revolution-day-1a2b3c4d",
      title: "Revolution Day",
      caption: "Happy Revolution Day!",
      altText: "Paper flags in green, white and red hang above a Smarter LLMClient.",
      linkUrl: "https://en.wikipedia.org/wiki/Mexican_Revolution",
      imageUrl: "/api/v1/doodles/artwork/3f5a0c9e7b1d4e2f8a6c5b4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f.svg?still=1",
      isDefault: false,
      aiCredit: "drawn",
    },
    {
      date: "2026-11-11",
      region: "pl",
      regionName: "Poland",
      theme: "ai-2026-11-11-pl-independence-day-5e6f7a8b",
      title: "Independence Day",
      caption: "",
      altText: "A white and red kite flies above a Smarter LLMClient.",
      linkUrl: "",
      imageUrl: "/api/v1/doodles/artwork/8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b.svg?still=1",
      isDefault: false,
      aiCredit: "drawn",
    },
  ],
};

/** The token usage api's response: the last 24 hours, by hour, with usage in three of them. */
export const tokenUsage: TokenUsageSeries = {
  periodicity: "24_hours",
  period: "hour",
  points: Array.from({ length: 24 }, (_, i) => {
    const prompt = [0, 0, 1200, 0, 2400, 1800][i % 6];
    const completion = [0, 0, 800, 0, 1600, 900][i % 6];
    return {
      period_start: new Date(Date.UTC(2026, 5, 15, i)).toISOString(),
      records: prompt ? 2 : 0,
      prompt_tokens: prompt,
      completion_tokens: completion,
      total_tokens: prompt + completion,
      total_cost: prompt ? 0.01 : 0,
    };
  }),
};

export function makeBudgetStatus(overrides: Partial<BudgetStatus> = {}): BudgetStatus {
  return {
    budget: "monthly_llm_budget",
    resource_locator: "llmclient:example",
    is_active: true,
    unit: "cost",
    period: "month",
    action: "block",
    start_date: "2026-01-01T00:00:00Z",
    expires_at: null,
    is_expired: false,
    period_start: "2026-06-01T00:00:00Z",
    period_end: "2026-07-01T00:00:00Z",
    periodic_limit: 100,
    periodic_actual: 42.5,
    periodic_percent: 43,
    absolute_limit: 0,
    absolute_actual: 312.75,
    absolute_percent: null,
    is_locked: false,
    lock_reason: null,
    ...overrides,
  };
}

export const budgets: BudgetStatus[] = [
  makeBudgetStatus(),
  makeBudgetStatus({
    budget: "daily_token_budget",
    resource_locator: "proxy:openai",
    unit: "tokens",
    period: "day",
    periodic_limit: 100000,
    periodic_actual: 100250,
    periodic_percent: 100,
    is_locked: true,
    lock_reason: "The daily token budget is exhausted.",
  }),
];

/** The budgets that the chart offers a superuser: the same, with the kind and name of their resources. */
export const chartedBudgets: ChartedBudget[] = [
  { ...budgets[0], resource_kind: "LLMClient", resource_name: "example" },
  { ...budgets[1], resource_kind: "Proxy", resource_name: "openai" },
];

export const budgetSeries: BudgetSeries[] = budgets.map((status) => ({
  status,
  series: ["2026-04-01", "2026-05-01", "2026-06-01"].map((start, i) => ({
    period_start: `${start}T00:00:00Z`,
    period_end: `${start}T00:00:00Z`,
    budget: status.periodic_limit,
    actual: [0.64, 0.97, 0.42][i] * status.periodic_limit,
    total_tokens: 0,
    total_cost: 0,
  })),
}));

/** The blog's newest posts that aren't announcements, as the backend returns them from blog.smarter.sh. */
export const blogPosts: BlogPostsResponse = {
  blogUrl: "https://blog.smarter.sh",
  posts: [
    {
      title: "What To Expect From A Smarter Hosting Partner",
      url: "https://blog.smarter.sh/2026/12/15/what-to-expect-from-a-smarter-hosting-partner/",
      publishedAt: "2026-12-15T16:58:10Z",
      excerpt: "A hosting partner runs a Smarter installation for an organization, and keeps it up to date.",
    },
    {
      title: "Self-onboarding to Smarter",
      url: "https://blog.smarter.sh/2026/12/14/self-onboarding-to-smarter/",
      publishedAt: "2026-12-14T23:33:39Z",
      excerpt: "How a new user goes from signing up to a deployed LLMClient, on their own.",
    },
    {
      title: "Smarter Hosting Options",
      url: "https://blog.smarter.sh/2026/12/12/smarter-hosting-options/",
      publishedAt: "2026-12-12T16:54:18Z",
      excerpt: "",
    },
  ],
};

/** The blog's newest announcements. */
export const blogAnnouncements: BlogPostsResponse = {
  blogUrl: "https://blog.smarter.sh",
  posts: [
    {
      title: "Smarter v0.50: Proxy Reports",
      url: "https://blog.smarter.sh/2026/12/10/release-smarter-v0-50/",
      publishedAt: "2026-12-10T15:00:00Z",
      excerpt: "Reports of every request through the Smarter Proxy, by API key and account.",
    },
  ],
};

/** The newest messages of #smarter, as the worker cached them. */
export const slackActivity: SlackActivityResponse = {
  channel: "smarter",
  slackUrl: "https://join.slack.com/t/example/shared_invite/zt-example",
  messages: [
    {
      text: "✅ Deployed v0.50.0 to prod",
      postedAt: "2026-12-15T18:04:00Z",
      url: "https://example.slack.com/archives/C0000000000/p1765821840000100",
    },
    {
      text: "❌ Tests failed: python shard 3 of 8",
      postedAt: "2026-12-15T16:30:00Z",
      url: "https://example.slack.com/archives/C0000000000/p1765816200000100",
    },
  ],
};
