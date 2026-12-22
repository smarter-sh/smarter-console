/**
 * The cli's usage reports api contract: generated from contract/cli-usage.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the usage reports of the Smarter cli's commands. Generated from smarter.apps.backoffice.api.web.cli.reports.contract; do not edit.
 */
export interface SmarterCliUsageApiContract {
  [k: string]: unknown;
}
/**
 * The commands of one command name, e.g. ``apply``.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliCommandCount".
 */
export interface CliCommandCount {
  /**
   * The command, e.g. apply, get or prompt.
   */
  command: string;
  /**
   * The commands that failed: a status of 400 or more.
   */
  errors: number;
  requests: number;
}
/**
 * One command: a journal entry.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliHistoryEntry".
 */
export interface CliHistoryEntry {
  /**
   * The command, e.g. apply.
   */
  command: string;
  /**
   * When the command ended, in UTC.
   */
  createdAt: string;
  /**
   * The key of the command's journal entry.
   */
  id: string;
  /**
   * The API key's public identifier, or null for none.
   */
  keyId: string | null;
  keyName: string;
  /**
   * The response's message, or its error, shortened; or null.
   */
  message: string | null;
  /**
   * The HTTP status of the response.
   */
  status: number;
  /**
   * The kind of the resource that it acted on, e.g. llmclient, or empty.
   */
  targetKind: string;
  /**
   * That resource's record locator, or empty.
   */
  targetLocator: string;
  /**
   * That resource's name, or empty, e.g. if it was deleted.
   */
  targetName: string;
  /**
   * The kind of resource, e.g. LLMClient.
   */
  thing: string;
  /**
   * The sender's profile id, or null if anonymous.
   */
  userProfileId: number | null;
  username: string;
}
/**
 * A page of the cli's history, newest first.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliHistoryPage".
 */
export interface CliHistoryPage {
  entries: CliHistoryEntry[];
  /**
   * The cursor of the next page, or null on the last page.
   */
  nextCursor: string | null;
  scope: "all" | "account" | "own";
}
/**
 * The page of the cli's history that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliHistoryQuery".
 */
export interface CliHistoryQuery {
  /**
   * Only the commands of the API key with this key id, or 'none' for those without one.
   */
  apiKey?: string | null;
  /**
   * The nextCursor of the previous page, for the commands before it. By default, the newest.
   */
  before?: string | null;
  /**
   * Only apply, delete, deploy and undeploy.
   */
  changesOnly?: boolean;
  /**
   * Only the commands of this name, e.g. apply.
   */
  command?: string | null;
  /**
   * Only the commands that failed: a status of 400 or more.
   */
  errorsOnly?: boolean;
  limit?: number;
  /**
   * Only the commands that acted on the resource with this record locator.
   */
  resource?: string | null;
  /**
   * Only the commands about this kind, e.g. LLMClient.
   */
  thing?: string | null;
  /**
   * Only the commands of the user with this profile id.
   */
  user?: number | null;
}
/**
 * One account's commands over the report's range.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageAccount".
 */
export interface CliUsageAccount {
  /**
   * The account's id, or null for anonymous commands.
   */
  accountId: number | null;
  accountNumber: string;
  errors: number;
  /**
   * The account's company name.
   */
  name: string;
  requests: number;
  /**
   * Its users who sent any of them.
   */
  users: number;
}
/**
 * One Smarter API key's commands over the report's range.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageApiKey".
 */
export interface CliUsageApiKey {
  errors: number;
  /**
   * The key's public identifier, or null for commands without a key.
   */
  keyId: string | null;
  /**
   * When the key sent its last command, in the range.
   */
  lastUsedAt: string | null;
  /**
   * The key's name, or empty for commands without a key, or a deleted key.
   */
  name: string;
  requests: number;
}
/**
 * One command name over the report's range.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageCommand".
 */
export interface CliUsageCommand {
  /**
   * The command, e.g. apply, get or prompt.
   */
  command: string;
  /**
   * The commands that failed: a status of 400 or more.
   */
  errors: number;
  requests: number;
  /**
   * The users who sent it.
   */
  users: number;
}
/**
 * The failed commands of one kind of resource, command and HTTP status.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageFailure".
 */
export interface CliUsageFailure {
  command: string;
  requests: number;
  status: number;
  thing: string;
}
/**
 * The commands about one kind of resource, e.g. LLMClient.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageKind".
 */
export interface CliUsageKind {
  /**
   * Its commands, by name, the most first.
   */
  commands: CliCommandCount[];
  errors: number;
  requests: number;
  /**
   * The kind of resource, e.g. LLMClient, or Prompt for the cli's prompts.
   */
  thing: string;
}
/**
 * The commands of one day, week, month or year.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsagePeriod".
 */
export interface CliUsagePeriod {
  /**
   * The accounts of those users.
   */
  accounts: number;
  /**
   * The commands that no user sent, e.g. example_manifest or version without a key.
   */
  anonymous: number;
  /**
   * The Smarter API keys that sent any of them.
   */
  apiKeys: number;
  /**
   * The period's commands, by name, the most first.
   */
  commands: CliCommandCount[];
  /**
   * The period's last day.
   */
  end: string;
  /**
   * The commands that failed: a status of 400 or more.
   */
  errors: number;
  /**
   * The users whose first command, as far back as the journal goes, was in this period.
   */
  newUsers: number;
  /**
   * The commands.
   */
  requests: number;
  /**
   * The period's first day.
   */
  start: string;
  /**
   * The users who sent any of them.
   */
  users: number;
}
/**
 * The report that a request asks for: its query string.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageQuery".
 */
export interface CliUsageQuery {
  /**
   * Only the commands of the API key with this key id, or 'none' for those without one.
   */
  apiKey?: string | null;
  /**
   * Only the commands of this name, e.g. apply.
   */
  command?: string | null;
  /**
   * The range's last day. By default, today.
   */
  end?: string | null;
  granularity?: "day" | "week" | "month" | "year";
  /**
   * The range's first day. By default, from the granularity.
   */
  start?: string | null;
  /**
   * Only the commands about this kind, e.g. LLMClient.
   */
  thing?: string | null;
  /**
   * Only the commands of the user with this profile id.
   */
  user?: number | null;
}
/**
 * The cli's usage report: its totals, one row per period, oldest first, and its breakdowns.
 *
 * Every figure counts the journal's entries of the cli's commands, for as long as the journal keeps them, filtered
 * by the query. The cli's ``prompt`` counts once, as ``Prompt`` ``prompt``; the LLMClient's own entry of it is
 * in the LLMClient's reports. users, apiKeys, resources and failures list at most :data:`MAX_ROWS` rows, the most
 * used first; accounts are a superuser's only.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageReport".
 */
export interface CliUsageReport {
  accounts: CliUsageAccount[];
  apiKey: string | null;
  apiKeys: CliUsageApiKey[];
  command: string | null;
  commands: CliUsageCommand[];
  end: string;
  failures: CliUsageFailure[];
  granularity: "day" | "week" | "month" | "year";
  kinds: CliUsageKind[];
  periods: CliUsagePeriod[];
  resources: CliUsageResource[];
  scope: "all" | "account" | "own";
  start: string;
  statuses: CliUsageStatus[];
  thing: string | null;
  totals: CliUsageTotals;
  user: number | null;
  users: CliUsageUser[];
}
/**
 * One resource that commands acted on, e.g. the LLMClient that an ``apply`` changed.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageResource".
 */
export interface CliUsageResource {
  /**
   * Its apply, delete, deploy and undeploy commands.
   */
  changes: number;
  errors: number;
  /**
   * The resource's id, or null if it was deleted.
   */
  id: number | null;
  /**
   * The resource's kind, as its record locator names it, e.g. llmclient.
   */
  kind: string;
  /**
   * When its last command was sent, in the range.
   */
  lastUsedAt: string;
  /**
   * The resource's name, or empty if it was deleted.
   */
  name: string;
  /**
   * The resource's record locator, the history's resource filter.
   */
  recordLocator: string;
  requests: number;
}
/**
 * The failed commands of one HTTP status.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageStatus".
 */
export interface CliUsageStatus {
  requests: number;
  status: number;
}
/**
 * What a set of commands adds up to.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageTotals".
 */
export interface CliUsageTotals {
  /**
   * The accounts of those users.
   */
  accounts: number;
  /**
   * The commands that no user sent, e.g. example_manifest or version without a key.
   */
  anonymous: number;
  /**
   * The Smarter API keys that sent any of them.
   */
  apiKeys: number;
  /**
   * The commands that failed: a status of 400 or more.
   */
  errors: number;
  /**
   * The commands.
   */
  requests: number;
  /**
   * The users who sent any of them.
   */
  users: number;
}
/**
 * One user's commands over the report's range.
 *
 * This interface was referenced by `SmarterCliUsageApiContract`'s JSON-Schema
 * via the `definition` "CliUsageUser".
 */
export interface CliUsageUser {
  errors: number;
  /**
   * When the user sent their first command, as far back as the journal goes.
   */
  firstUsedAt: string | null;
  /**
   * When the user sent their last command, in the range.
   */
  lastUsedAt: string | null;
  requests: number;
  /**
   * The user's profile id, or null for anonymous commands.
   */
  userProfileId: number | null;
  /**
   * The user's username, or '(anonymous)'.
   */
  username: string;
}
