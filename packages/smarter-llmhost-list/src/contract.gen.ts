/**
 * The LLMHost reports api contract: generated from contract/llmhost-reports.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The request and response of the LLMHosts report. Generated from smarter.apps.backoffice.llmhost.api.web.reports.contract; do not edit.
 */
export interface SmarterLLMHostReportsApiContract {
  [k: string]: unknown;
}
/**
 * One LLMHostCompute, a kind of node that LLMHosts run on, and what its nodes cost over the report's range.
 *
 * This interface was referenced by `SmarterLLMHostReportsApiContract`'s JSON-Schema
 * via the `definition` "LLMHostComputeRow".
 */
export interface LLMHostComputeRow {
  /**
   * Its owner's account.
   */
  companyName: string;
  computeId: number;
  /**
   * What its nodes were charged over the range, in USD.
   */
  cost: number;
  /**
   * The hours of the range that it had a node that was charged.
   */
  hoursCharged: number;
  instanceType: string;
  /**
   * The LLMHosts that name it, of any owner.
   */
  llmhosts: number;
  maxNodes: number;
  name: string;
  /**
   * The price of a node per hour, in USD, or null for none: its nodes aren't charged.
   */
  pricePerHour: number | null;
  readyNodes: number;
  /**
   * Its owner, who is charged for its nodes.
   */
  username: string;
}
/**
 * What the computes' nodes were charged in one period.
 *
 * This interface was referenced by `SmarterLLMHostReportsApiContract`'s JSON-Schema
 * via the `definition` "LLMHostCostPeriod".
 */
export interface LLMHostCostPeriod {
  /**
   * In USD.
   */
  cost: number;
  /**
   * The period's last day.
   */
  end: string;
  /**
   * The period's first day.
   */
  start: string;
}
/**
 * One event of an LLMHost.
 *
 * This interface was referenced by `SmarterLLMHostReportsApiContract`'s JSON-Schema
 * via the `definition` "LLMHostReportEvent".
 */
export interface LLMHostReportEvent {
  createdAt: string;
  eventId: number;
  eventType: "launched" | "status_changed" | "destroyed" | "nodes_scaled" | "error";
  /**
   * The LLMHost's id, or null if it was deleted.
   */
  llmhostId: number | null;
  message: string;
  /**
   * The LLMHost's name.
   */
  name: string;
  /**
   * The LLMHost's status, after the event.
   */
  status: "provisioning" | "pending" | "downloading" | "deploying" | "active" | "degraded" | "inactive" | "error";
}
/**
 * One LLMHost: what it is now, and what it did over the report's range.
 *
 * This interface was referenced by `SmarterLLMHostReportsApiContract`'s JSON-Schema
 * via the `definition` "LLMHostReportRow".
 */
export interface LLMHostReportRow {
  /**
   * Its owner's account.
   */
  companyName: string;
  /**
   * The name of its LLMHostCompute, or null.
   */
  compute: string | null;
  /**
   * What its replicas cost per hour while it is deployed, in USD, or null if it has no price.
   */
  costPerHour: number | null;
  /**
   * When it was last launched, or null for never.
   */
  deployedAt: string | null;
  /**
   * Its inference server, e.g. vllm.
   */
  engine: string;
  /**
   * How many errors it had in the range.
   */
  errors: number;
  /**
   * Its estimated cost since it was last launched, in USD, or null.
   */
  estimatedCost: number | null;
  /**
   * Their type, e.g. L4, or empty.
   */
  gpuType: string;
  /**
   * The GPUs that it uses now: none while it isn't deployed.
   */
  gpus: number;
  /**
   * The hours of the range that it was deployed, by its events.
   */
  hoursDeployed: number;
  /**
   * The hours of the range that it was active, or degraded, by its events.
   */
  hoursServing: number;
  /**
   * How often it was launched in the range.
   */
  launches: number;
  llmhostId: number;
  /**
   * The model that it serves, or empty.
   */
  model: string;
  name: string;
  readyReplicas: number;
  replicas: number;
  status: "provisioning" | "pending" | "downloading" | "deploying" | "active" | "degraded" | "inactive" | "error";
  /**
   * How long ago that was, or null while it isn't deployed.
   */
  uptimeHours: number | null;
  /**
   * Its owner.
   */
  username: string;
}
/**
 * The report's LLMHosts and computes, added up.
 *
 * This interface was referenced by `SmarterLLMHostReportsApiContract`'s JSON-Schema
 * via the `definition` "LLMHostReportTotals".
 */
export interface LLMHostReportTotals {
  /**
   * Those whose replicas are all ready now.
   */
  active: number;
  /**
   * What the computes' nodes were charged, in USD.
   */
  computeCost: number;
  /**
   * What the deployed LLMHosts cost per hour now, in USD.
   */
  costPerHour: number;
  /**
   * Those that are deployed now.
   */
  deployed: number;
  errors: number;
  gpus: number;
  /**
   * Those whose status is error now.
   */
  inError: number;
  launches: number;
  llmhosts: number;
}
/**
 * The LLMHosts report that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterLLMHostReportsApiContract`'s JSON-Schema
 * via the `definition` "LLMHostsQuery".
 */
export interface LLMHostsQuery {
  /**
   * The range's last day. By default, today.
   */
  end?: string | null;
  granularity?: "day" | "week" | "month" | "year";
  /**
   * The range's first day. By default, from the granularity.
   */
  start?: string | null;
}
/**
 * The LLMHosts and LLMHostComputes of the users whom the signed-in user may see.
 *
 * This interface was referenced by `SmarterLLMHostReportsApiContract`'s JSON-Schema
 * via the `definition` "LLMHostsReport".
 */
export interface LLMHostsReport {
  /**
   * The computes, the costliest first.
   */
  computes: LLMHostComputeRow[];
  end: string;
  /**
   * How many events the range has.
   */
  eventCount: number;
  /**
   * The range's latest events, newest first, at most 50.
   */
  events: LLMHostReportEvent[];
  granularity: "day" | "week" | "month" | "year";
  /**
   * Those in error, the others that are deployed, the rest.
   */
  llmhosts: LLMHostReportRow[];
  /**
   * Every period of the range, oldest first.
   */
  periods: LLMHostCostPeriod[];
  scope: "all" | "account" | "own";
  start: string;
  totals: LLMHostReportTotals;
}
