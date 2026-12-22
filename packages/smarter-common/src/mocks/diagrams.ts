/**
 * Example data for the diagrams of a resource, for their stories and tests, and MSW handlers that answer their api as
 * the Smarter backend does (smarter.apps.backoffice.dashboard.diagrams). components/Diagrams/contract.test.ts checks the data
 * against the contract.
 */
import { http, HttpResponse } from "msw";

import { DIAGRAMS_URL } from "../components/Diagrams/api";
import type {
  BudgetCheck,
  BudgetChecks,
  BudgetGauge,
  ChangeReach,
  PromptCheck,
  PromptPath,
  ReachedResource,
  TriedText,
  TryResult,
} from "../components/Diagrams/contract.gen";

/** The LLMClient of the example diagrams. */
export const DIAGRAM_LOCATOR = "llmclient-rMTAwMDAyMgx";

/** The message of the example guardrail that blocks. */
export const BLOCKED_MESSAGE = "Please don't send card numbers.";

/** A time that is some days from now, as the api sends it. */
export function daysFromNow(days: number): string {
  // a few minutes more, so that the words for it don't change while a test runs.
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString();
}

/** A guardrail that the user may read, which redacts. */
export function makeCheck(name: string, overrides: Partial<PromptCheck> = {}): PromptCheck {
  return {
    name,
    description: "",
    url: `/guardrail/guardrails/${name}/`,
    priority: 100,
    action: "redact",
    isMonitor: false,
    blocksOnFailure: false,
    callsModel: false,
    isBoth: false,
    message: null,
    ...overrides,
  };
}

/** A guardrail that the user may not read. */
export const hiddenCheck: PromptCheck = {
  name: null,
  description: "",
  url: null,
  priority: null,
  action: null,
  isMonitor: false,
  blocksOnFailure: false,
  callsModel: false,
  isBoth: false,
  message: null,
};

/** An LLMClient whose message passes two guardrails, and whose reply passes one that is in monitor mode. */
export const promptPath: PromptPath = {
  kind: "LLMClient",
  name: "stackademy_sql",
  isOn: true,
  input: [
    makeCheck("no_cards", {
      priority: 10,
      action: "block",
      blocksOnFailure: true,
      message: BLOCKED_MESSAGE,
      description: "Card numbers never reach the model.",
    }),
    makeCheck("hide_emails", { priority: 20, isBoth: true }),
  ],
  model: { provider: "openai", model: "gpt-5-mini", tools: ["weather", "stackademy_sql"], hiddenTools: 1 },
  output: [
    makeCheck("no_legal_advice", { priority: 50, action: "block", isMonitor: true, callsModel: true }),
    makeCheck("hide_emails", { priority: 20, isBoth: true }),
  ],
  off: ["old_filter"],
};

/** A path that nothing checks. */
export const uncheckedPath: PromptPath = { ...promptPath, input: [], output: [], off: [] };

/** A Proxy's path: its callers name the model, and have their own tools. */
export const proxyPath: PromptPath = {
  ...promptPath,
  kind: "Proxy",
  name: "openai_proxy",
  input: [hiddenCheck],
  model: { provider: "openai", model: null, tools: [], hiddenTools: 0 },
  output: [],
  off: [],
};

/** A message with a card number, which the first guardrail blocks. */
export const blockedResult: TryResult = {
  stage: "input",
  isBlocked: true,
  text: BLOCKED_MESSAGE,
  checks: [{ name: "no_cards", outcome: "blocked", text: null, reason: "A card number" }],
};

/** A message with an email address, which the second guardrail hides. */
export const redactedResult: TryResult = {
  stage: "input",
  isBlocked: false,
  text: "Write to [REDACTED]",
  checks: [
    { name: "no_cards", outcome: "passed", text: null, reason: null },
    { name: "hide_emails", outcome: "redacted", text: "Write to [REDACTED]", reason: null },
  ],
};

/** A budget of 5 USD per day, of which 3.20 is used. */
export function makeGauge(budget: string, overrides: Partial<BudgetGauge> = {}): BudgetGauge {
  return {
    budget,
    unit: "cost",
    period: "day",
    limit: 5,
    actual: 3.2,
    percent: 64,
    warningPercent: 80,
    isWarnOnly: false,
    renewsAt: daysFromNow(0.5),
    stopsAt: null,
    message: null,
    ...overrides,
  };
}

/** A resource without a budget. */
export function makeBudgetCheck(role: BudgetCheck["role"], overrides: Partial<BudgetCheck> = {}): BudgetCheck {
  return { role, name: null, isHidden: false, stoppedMessage: null, gauges: [], ...overrides };
}

/** Budgets of which the account's runs out first, in 3 days. */
export const budgetChecks: BudgetChecks = {
  kind: "LLMClient",
  name: "stackademy_sql",
  payer: "you",
  hasOtherPayer: true,
  isStopped: false,
  checks: [
    makeBudgetCheck("provider", { isHidden: true }),
    makeBudgetCheck("llmclient", { name: "stackademy_sql", gauges: [makeGauge("chat_daily")] }),
    makeBudgetCheck("user", {
      name: "Ada Lovelace",
      gauges: [makeGauge("ada_alert", { isWarnOnly: true, percent: 91, actual: 4.55 })],
    }),
    makeBudgetCheck("account", {
      name: "Stackademy",
      gauges: [
        makeGauge("school_total", {
          period: null,
          unit: "tokens",
          limit: 1_000_000,
          actual: 850_000,
          percent: 85,
          renewsAt: null,
          stopsAt: daysFromNow(3),
        }),
      ],
    }),
  ],
  tools: [makeBudgetCheck("tool", { name: "weather", gauges: [makeGauge("weather_monthly", { period: "month" })] })],
  first: { check: 3, gauge: 0 },
};

/** The same budgets, for the prompts that the LLMClient's owner pays for. */
export const ownerBudgetChecks: BudgetChecks = {
  ...budgetChecks,
  payer: "owner",
  checks: [
    makeBudgetCheck("llmclient", { name: "stackademy_sql", gauges: [makeGauge("chat_daily")] }),
    makeBudgetCheck("user", { name: "Grace Hopper", isHidden: true }),
    makeBudgetCheck("api_key"),
  ],
  tools: [],
  first: null,
};

/** A budget that is used up, so no prompt gets through. */
export const stoppedBudgetChecks: BudgetChecks = {
  ...budgetChecks,
  hasOtherPayer: false,
  isStopped: true,
  checks: [
    makeBudgetCheck("llmclient", {
      name: "stackademy_sql",
      stoppedMessage: "The class has used today's budget.",
      gauges: [makeGauge("chat_daily", { actual: 5.1, percent: 102, stopsAt: daysFromNow(0) })],
    }),
  ],
  tools: [],
  first: { check: 0, gauge: 0 },
};

/** A resource that a change reaches. */
export function makeReached(
  kind: string,
  name: string | null,
  usedThrough: string[],
  overrides: Partial<ReachedResource> = {},
): ReachedResource {
  const recordLocator = `${kind.toLowerCase()}-${name ?? "hidden"}`;
  return {
    node: {
      kind,
      icon: "abstract-26",
      name,
      owner: name && "Ada Lovelace (ada)",
      recordLocator,
      url: name && `/console/${name}/`,
      detailUrl: name && `/api/web/dashboard/resource/${kind}/${recordLocator}/`,
      readable: name !== null,
      children: [],
    },
    account: null,
    isOtherAccount: false,
    isLive: null,
    usedThrough,
    ...overrides,
  };
}

/** A Secret that a Provider uses, and through it a plugin, two LLMClients and more. */
export const changeReach: ChangeReach = {
  kind: "Secret",
  name: "openai_api_key",
  isLive: null,
  levels: [
    { resources: [makeReached("Provider", "openai", ["example-r1"])], more: 0 },
    {
      resources: [
        makeReached("LLMClient", "stackademy", ["provider-openai"], { isLive: true }),
        makeReached("LLMClient", "partner_chat", ["provider-openai"], {
          isLive: false,
          isOtherAccount: true,
          account: "Partner",
        }),
        makeReached("Proxy", null, ["provider-openai"], { isLive: false, isOtherAccount: true }),
        makeReached("SqlPlugin", "courses", ["provider-openai"]),
      ],
      more: 2,
    },
    {
      resources: [
        makeReached("LLMClient", "course_advisor", ["sqlplugin-courses", "sqlplugin-not-drawn"], { isLive: true }),
      ],
      more: 0,
    },
  ],
  total: 8,
  accounts: 2,
  live: 2,
  isPartial: false,
};

export interface DiagramAnswers {
  path?: PromptPath;
  result?: TryResult;
  budgets?: BudgetChecks;
  ownerBudgets?: BudgetChecks;
  reach?: ChangeReach;
}

/** Handlers that answer the diagrams of every resource, with the example data unless the answers say otherwise. */
export function diagramHandlers({
  path = promptPath,
  result,
  budgets = budgetChecks,
  ownerBudgets = ownerBudgetChecks,
  reach = changeReach,
}: DiagramAnswers = {}) {
  const url = `${DIAGRAMS_URL}:recordLocator/`;
  return [
    http.get(`${url}prompt-path/`, () => HttpResponse.json(path)),
    http.post(`${url}prompt-path/`, async ({ request }) => {
      const { text } = (await request.json()) as TriedText;
      return HttpResponse.json(result ?? (text.includes("4111") ? blockedResult : redactedResult));
    }),
    http.get(`${url}budgets/`, ({ request }) => {
      const payer = new URL(request.url).searchParams.get("payer");
      return HttpResponse.json(payer === "owner" ? ownerBudgets : budgets);
    }),
    http.get(`${url}change-reach/`, () => HttpResponse.json(reach)),
  ];
}

/** Handlers for an api that has no diagrams of a resource. */
export const diagramErrorHandlers = [
  http.get(`${DIAGRAMS_URL}:recordLocator/:diagram/`, () =>
    HttpResponse.json({ error: "Not found." }, { status: 404 }),
  ),
];
