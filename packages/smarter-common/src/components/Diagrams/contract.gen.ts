/**
 * The resource diagrams' api contract: generated from contract/resource-diagrams.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The web console's diagrams of what a resource's settings result in: what happens to a prompt, which budget stops it first, and what a change reaches. Generated from smarter.apps.backoffice.dashboard.diagrams.contract; do not edit.
 */
export interface SmarterResourceDiagramsContract {
  [k: string]: unknown;
}
/**
 * A resource whose budgets a prompt must respect.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "BudgetCheck".
 */
export interface BudgetCheck {
  gauges: BudgetGauge[];
  /**
   * Whether the user may not see if it has budgets.
   */
  isHidden: boolean;
  /**
   * Its name, or null if it can't be named.
   */
  name: string | null;
  role: "provider" | "llmclient" | "proxy" | "user" | "account" | "api_key" | "tool";
  /**
   * What a prompt is told now, if a budget of it stops prompts, or null.
   */
  stoppedMessage: string | null;
}
/**
 * A limit of a budget, and how much of it is used.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "BudgetGauge".
 */
export interface BudgetGauge {
  actual: number;
  /**
   * The budget's name.
   */
  budget: string;
  /**
   * Whether reaching the limit only sends a signal, and stops nobody.
   */
  isWarnOnly: boolean;
  limit: number;
  /**
   * What the budget tells people when it stops them.
   */
  message: string | null;
  percent: number;
  /**
   * The billing period of the limit, or null for a limit on the total.
   */
  period: ("hour" | "day" | "week" | "month") | null;
  /**
   * When the billing period ends.
   */
  renewsAt: string | null;
  /**
   * When it will stop prompts, if spending goes on as it did. Null if it won't, or it is too early.
   */
  stopsAt: string | null;
  unit: "cost" | "tokens";
  /**
   * The percentage at which a warning is sent, or 0 for never.
   */
  warningPercent: number;
}
/**
 * The budgets that a prompt must respect, and which one stops it first.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "BudgetChecks".
 */
export interface BudgetChecks {
  /**
   * What a prompt is checked against, in order.
   */
  checks: BudgetCheck[];
  /**
   * What stops prompts, or will first at the pace of now, or null if nothing will.
   */
  first: BudgetRef | null;
  /**
   * Whether someone else pays for other prompts, e.g. the owner.
   */
  hasOtherPayer: boolean;
  /**
   * Whether a budget stops prompts now.
   */
  isStopped: boolean;
  kind: "LLMClient" | "Proxy";
  name: string;
  /**
   * Who pays for the prompts that the diagram is of.
   */
  payer: "you" | "owner";
  /**
   * The tools that have a budget, which stops the tool, but not the prompt.
   */
  tools: BudgetCheck[];
}
/**
 * A gauge of the diagram, or a check whose gauges the user may not see.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "BudgetRef".
 */
export interface BudgetRef {
  /**
   * The index of the check.
   */
  check: number;
  /**
   * The index of its gauge.
   */
  gauge: number | null;
}
/**
 * Everything that uses a resource, directly or not.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "ChangeReach".
 */
export interface ChangeReach {
  /**
   * How many accounts they are in.
   */
  accounts: number;
  /**
   * Whether people can use the resource itself now.
   */
  isLive: boolean | null;
  /**
   * Whether there are more than were looked for.
   */
  isPartial: boolean;
  kind: string;
  /**
   * The first has the resources that use it directly.
   */
  levels: ReachLevel[];
  /**
   * How many of them people can use now.
   */
  live: number;
  name: string;
  /**
   * How many resources a change reaches.
   */
  total: number;
}
/**
 * The resources that are the same number of steps from the one that is changed.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "ReachLevel".
 */
export interface ReachLevel {
  /**
   * How many more there are that the diagram doesn't draw.
   */
  more: number;
  resources: ReachedResource[];
}
/**
 * A resource that a change reaches.
 *
 * ``node`` is the resource. It has no description of its own, which would make the TypeScript generator copy the
 * node's type.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "ReachedResource".
 */
export interface ReachedResource {
  /**
   * Its account's name, if the user may open the account.
   */
  account: string | null;
  /**
   * Whether people can use it now: a deployed LLMClient, or an active Proxy.
   */
  isLive: boolean | null;
  /**
   * Whether it is in another account than the one changed.
   */
  isOtherAccount: boolean;
  node: SAMDependencyTreeNode;
  /**
   * The record locators of what it uses on the way to the resource changed.
   */
  usedThrough: string[];
}
/**
 * A resource in a dependency tree: the resource, and, recursively, every resource that it uses.
 *
 * It is the opposite direction of :class:`smarter.lib.manifest.models.SAMDependency`, which lists the resources
 * that depend on a resource. An LLMClient's tree has its Provider, its plugins, their Connections, and those
 * Connections' Secrets. See :func:`smarter.apps.backoffice.dashboard.dependency_tree.dependency_tree`.
 *
 * A resource that the user may not read keeps its kind and record locator, so that the tree still
 * shows that something is there, but not its name, owner or urls, or what it uses in turn.
 *
 * Each readable resource has two urls: ``url``, its manifest page in the web console, where its
 * manifest can be edited, and ``detailUrl``, the api of its detail (its manifest, what it uses and
 * what uses it), which a resource's detail dialog in the web console shows when its card is chosen.
 *
 * Example:
 *
 * .. code-block:: json
 *
 *     {
 *       "kind": "LLMClient",
 *       "icon": "artificial-intelligence",
 *       "name": "stackademy_sql",
 *       "owner": "Ada Lovelace (ada)",
 *       "recordLocator": "llmclient-rMTAwMDAxMwx",
 *       "url": "/workbench/llm-clients/rMTAwMDAxMwx/manifest/",
 *       "detailUrl": "/api/web/dashboard/resource/LLMClient/llmclient-rMTAwMDAxMwx/",
 *       "readable": true,
 *       "children": [
 *         {
 *           "kind": "SqlPlugin",
 *           "icon": "file-sheet",
 *           "name": "stackademy_sql",
 *           "owner": "Ada Lovelace (ada)",
 *           "recordLocator": "pluginmeta-rMTEx",
 *           "url": "/llm-tools/plugins/rMTEx/",
 *           "detailUrl": "/api/web/dashboard/resource/SqlPlugin/pluginmeta-rMTEx/",
 *           "readable": true,
 *           "children": []
 *         }
 *       ]
 *     }
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "SAMDependencyTreeNode".
 */
export interface SAMDependencyTreeNode {
  /**
   * children[List]: The resources that this resource uses, each with its own tree. Read only.
   */
  children: SAMDependencyTreeNode[];
  /**
   * detailUrl[String]: The path of the api of the resource's detail in the web console: its manifest, the resources that it uses and those that use it. See smarter.apps.backoffice.dashboard.console_pages.resource_detail_url(). None if the user may not read it, or on a public page. Read only.
   */
  detailUrl: string | null;
  /**
   * icon[String]: The kind's icon in the web console, a Keen Icons name without its ki- prefix, e.g. lock-2 for a Secret. See sam_kind_icon(). Read only.
   */
  icon: string;
  /**
   * kind[String]: The SAM kind of the resource, e.g. LLMClient. Read only.
   */
  kind: string;
  /**
   * name[String]: The name of the resource, or an Extension's slug, e.g. weather. None if the user may not read it. Read only.
   */
  name: string | null;
  /**
   * owner[String]: Who owns the resource: its owner's full name and username, e.g. Ada Lovelace (ada), or an Extension's publisher. None if the user may not read it, or if it has no owner. Read only.
   */
  owner: string | null;
  /**
   * readable[Boolean]: Whether the user may read the resource. Read only.
   */
  readable: boolean;
  /**
   * recordLocator[String]: The resource's record locator, e.g. llmclient-rMTAwMDAxMwx, from which its web console url is derived. None for a resource that has none, e.g. a User. Read only.
   */
  recordLocator: string | null;
  /**
   * url[String]: The path of the resource's manifest page in the web console, where its manifest can be edited, derived from its record locator. None if it has no page, or if the user may not read it. Read only.
   */
  url: string | null;
  [k: string]: unknown;
}
/**
 * A guardrail, where it checks a prompt.
 *
 * One that the user may not read has only its place among the others.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "PromptCheck".
 */
export interface PromptCheck {
  /**
   * What it does when it triggers.
   */
  action: ("log" | "flag" | "redact" | "transform" | "block" | "escalate") | null;
  /**
   * Whether the prompt is blocked if the check fails.
   */
  blocksOnFailure: boolean;
  /**
   * Whether the check calls a Provider, which costs tokens.
   */
  callsModel: boolean;
  /**
   * The guardrail's description.
   */
  description: string;
  /**
   * Whether it checks both the message and the reply.
   */
  isBoth: boolean;
  /**
   * Whether it only records what it would have done.
   */
  isMonitor: boolean;
  /**
   * What the user is told when it blocks, if it can block.
   */
  message: string | null;
  /**
   * The guardrail's name, or null if the user may not read it.
   */
  name: string | null;
  /**
   * Its priority. The lowest runs first.
   */
  priority: number | null;
  /**
   * Its manifest page in the web console.
   */
  url: string | null;
}
/**
 * The model that answers a prompt, and what it can use to do so.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "PromptModel".
 */
export interface PromptModel {
  /**
   * How many more it can use that the user may not read.
   */
  hiddenTools: number;
  /**
   * The model, or null when the caller of a Proxy names it.
   */
  model: string | null;
  /**
   * The Provider's name, or null if it can't be named.
   */
  provider: string | null;
  /**
   * The plugins, MCPClients and so on that it can use.
   */
  tools: string[];
}
/**
 * What happens to a prompt that is sent to an LLMClient, or through a Proxy.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "PromptPath".
 */
export interface PromptPath {
  /**
   * The guardrails that check the message, in their order.
   */
  input: PromptCheck[];
  /**
   * Whether it takes prompts. An inactive Proxy refuses every one.
   */
  isOn: boolean;
  kind: "LLMClient" | "Proxy";
  model: PromptModel;
  name: string;
  /**
   * The names of its guardrails that are turned off, so they check nothing.
   */
  off: string[];
  /**
   * The guardrails that check the reply, in their order.
   */
  output: PromptCheck[];
}
/**
 * What a guardrail did to the text.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "TriedCheck".
 */
export interface TriedCheck {
  /**
   * The guardrail's name, or null if the user may not read it.
   */
  name: string | null;
  outcome:
    | "passed"
    | "logged"
    | "flagged"
    | "redacted"
    | "transformed"
    | "escalated"
    | "blocked"
    | "monitored"
    | "failed"
    | "failed_blocked";
  /**
   * Why it triggered, in its own words, if it says.
   */
  reason: string | null;
  /**
   * The text after it, if the guardrail changed it.
   */
  text: string | null;
}
/**
 * A text that the user tries: a message, or a reply.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "TriedText".
 */
export interface TriedText {
  /**
   * Whether it is a message, or the model's reply.
   */
  stage: "input" | "output";
  text: string;
}
/**
 * What the guardrails of one stage did to a text.
 *
 * The ones after a guardrail that blocked didn't run.
 *
 * This interface was referenced by `SmarterResourceDiagramsContract`'s JSON-Schema
 * via the `definition` "TryResult".
 */
export interface TryResult {
  checks: TriedCheck[];
  isBlocked: boolean;
  stage: "input" | "output";
  /**
   * What goes on: the text as the guardrails left it, or if one blocked, its message.
   */
  text: string;
}
