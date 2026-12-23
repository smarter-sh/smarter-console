/**
 * The account reports api contract: generated from contract/account-reports.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the account reports: the user list, the account choices, a user's detail, the account summary, an account's detail, a class's and a student's progress, the budget history, the credentials, the latency, and the errors. Generated from smarter.apps.core.account.api.web.reports.contract; do not edit.
 */
export interface SmarterAccountReportsApiContract {
  [k: string]: unknown;
}
/**
 * One journaled command that one of the account's users ran, as the dashboard's Recent Activity lists it.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountActivity".
 */
export interface AccountActivity {
  /**
   * The command, e.g. apply or prompt.
   */
  command: string;
  /**
   * When the command ran.
   */
  createdAt: string | null;
  /**
   * The http status of its response.
   */
  statusCode: number;
  /**
   * The kind of resource that it ran on, e.g. Plugin.
   */
  thing: string;
  /**
   * The tokens that it used, for a prompt or a passthrough that reported them, or null.
   */
  totalTokens: number | null;
  /**
   * Who ran it, or null if anonymous.
   */
  username: string | null;
}
/**
 * An account that the Account filter suggests.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountChoice".
 */
export interface AccountChoice {
  accountId: number;
  accountNumber: string;
  companyName: string;
}
/**
 * The accounts that the Account filter suggests for some text.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountChoices".
 */
export interface AccountChoices {
  /**
   * The accounts that contain it, by company name, at most 20.
   */
  accounts: AccountChoice[];
  /**
   * The text that the user typed.
   */
  query: string;
}
/**
 * The query string of the account choices.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountChoicesQuery".
 */
export interface AccountChoicesQuery {
  /**
   * The text that the user typed: the start of, or any part of, a company name.
   */
  q?: string;
}
/**
 * The query string of an account's detail: its range, as a user's detail has.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountDetailQuery".
 */
export interface AccountDetailQuery {
  /**
   * The range's last day, or null for today.
   */
  end?: string | null;
  /**
   * The range's first day, or null for the last 12 months. Its month is reported whole.
   */
  start?: string | null;
}
/**
 * One account: its attributes, its users, its resources, its recent activity and its usage by month.
 *
 * An account's usage is the calls charged to it, from any of its users. ``lifetime`` is its usage since it was
 * created, and ``totals`` the months' usage, added up. ``lastActivity`` is the later of its last LLM call and its
 * users' last sign-in. ``activity`` is empty while the journal isn't written: see ``journalEnabled``.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountDetailReport".
 */
export interface AccountDetailReport {
  accountId: number;
  accountNumber: string;
  /**
   * Its users' latest journaled commands, newest first.
   */
  activity: AccountActivity[];
  address1: string;
  address2: string;
  city: string;
  companyName: string;
  country: string;
  /**
   * When the account was created.
   */
  createdAt: string;
  currency: string;
  /**
   * The report's last day.
   */
  end: string;
  /**
   * Whether the account is active.
   */
  isActive: boolean;
  /**
   * Whether it is the organization's default account.
   */
  isDefaultAccount: boolean;
  /**
   * Whether the journal is being written.
   */
  journalEnabled: boolean;
  language: string;
  /**
   * The later of its last LLM call and its users' last sign-in, or null if it has neither.
   */
  lastActivity: string | null;
  /**
   * When one of its users last signed in, or null if never.
   */
  lastLogin: string | null;
  lifetime: UserUsageTotals;
  /**
   * The usage of each month of the range, oldest first.
   */
  months: UserUsageMonth[];
  /**
   * The company name of the account above it, or null.
   */
  parent: string | null;
  /**
   * Its LLMClients that aren't deployed.
   */
  pendingDeployments: number;
  phoneNumber: string;
  postalCode: string;
  /**
   * How many of each kind of resource it has, by kind.
   */
  resources: ResourceCount[];
  scope: "all" | "account" | "own";
  /**
   * The first day of the report's first month.
   */
  start: string;
  state: string;
  timezone: string;
  totals: UserUsageTotals;
  /**
   * When the account was last changed.
   */
  updatedAt: string;
  /**
   * Its users.
   */
  users: number;
}
/**
 * What a set of LLM calls adds up to.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "UserUsageTotals".
 */
export interface UserUsageTotals {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  promptTokens: number;
  /**
   * The LLM calls.
   */
  requests: number;
  totalTokens: number;
}
/**
 * A user's usage in one month.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "UserUsageMonth".
 */
export interface UserUsageMonth {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * The month's last day.
   */
  end: string;
  promptTokens: number;
  /**
   * The LLM calls.
   */
  requests: number;
  /**
   * The month's first day.
   */
  start: string;
  totalTokens: number;
}
/**
 * How many resources of one kind an account's users own.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ResourceCount".
 */
export interface ResourceCount {
  count: number;
  /**
   * The resources' model, e.g. LLMClient, Secret or SmarterAuthToken.
   */
  kind: string;
}
/**
 * The query string of the account summary.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountSummaryQuery".
 */
export interface AccountSummaryQuery {
  /**
   * Only the accounts whose company name contains this, ignoring case.
   */
  account?: string | null;
  /**
   * The month, YYYY-MM, or null for this month, in UTC.
   */
  month?: string | null;
}
/**
 * The account summary: one row per account that the signed-in user may see, with its usage in one month.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountSummaryReport".
 */
export interface AccountSummaryReport {
  /**
   * The Account filter: only the accounts whose company name contains it, or null for all.
   */
  account: string | null;
  /**
   * The accounts, by company name.
   */
  accounts: AccountSummaryRow[];
  /**
   * The month's last day.
   */
  end: string;
  /**
   * The month, YYYY-MM.
   */
  month: string;
  scope: "all" | "account" | "own";
  /**
   * The month's first day.
   */
  start: string;
  totals: UserUsageTotals;
  /**
   * The users of every row.
   */
  users: number;
}
/**
 * One account of the summary, with its usage in the month: the calls charged to the account, from any of its users.
 *
 * ``lastActivity`` is the later of the account's last LLM call, at any time, and its users' last sign-in.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountSummaryRow".
 */
export interface AccountSummaryRow {
  accountId: number;
  accountNumber: string;
  companyName: string;
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * When the account was created.
   */
  createdAt: string;
  /**
   * Whether the account is active.
   */
  isActive: boolean;
  /**
   * The later of its last LLM call and its users' last sign-in, or null if it has neither.
   */
  lastActivity: string | null;
  promptTokens: number;
  /**
   * The LLM calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * Its users.
   */
  users: number;
}
/**
 * One user of an account, with their lifetime usage in it.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountUser".
 */
export interface AccountUser {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  /**
   * When the user joined the account.
   */
  dateJoined: string;
  email: string;
  /**
   * The user's first and last names, or empty.
   */
  fullName: string;
  /**
   * Whether the user administers the account.
   */
  isAccountAdmin: boolean;
  /**
   * Whether the user may sign in.
   */
  isActive: boolean;
  /**
   * When the user last signed in, or null if never.
   */
  lastLogin: string | null;
  promptTokens: number;
  /**
   * The LLM calls.
   */
  requests: number;
  totalTokens: number;
  /**
   * The user's profile id in the account, for the user's detail.
   */
  userProfileId: number;
  username: string;
}
/**
 * One account's band of the user list: its users, and their subtotals (``totals``), their lifetime usage added up.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountUsersBand".
 */
export interface AccountUsersBand {
  accountId: number;
  accountNumber: string;
  companyName: string;
  /**
   * Whether the account is active.
   */
  isActive: boolean;
  totals: UserUsageTotals;
  /**
   * Its users, by username.
   */
  users: AccountUser[];
}
/**
 * The query string of the user list.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountUsersQuery".
 */
export interface AccountUsersQuery {
  /**
   * Only the accounts whose company name contains this, ignoring case.
   */
  account?: string | null;
}
/**
 * The user list: every user that the signed-in user may see, banded by account, and every band's ``totals``.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "AccountUsersReport".
 */
export interface AccountUsersReport {
  /**
   * The Account filter: only the accounts whose company name contains it, or null for all.
   */
  account: string | null;
  /**
   * The bands, by company name.
   */
  accounts: AccountUsersBand[];
  scope: "all" | "account" | "own";
  totals: UserUsageTotals;
  /**
   * The users of every band.
   */
  users: number;
}
/**
 * A resource's spending in one billing period, beside the budget's periodic limit as it is now.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "BudgetHistoryPeriod".
 */
export interface BudgetHistoryPeriod {
  /**
   * The spending, in the budget's unit, from when the budget was attached.
   */
  actual: number;
  /**
   * Whether the spending reached the periodic limit.
   */
  isOver: boolean;
  /**
   * The spending's share of the periodic limit, or null for none.
   */
  percent: number | null;
  /**
   * The period's beginning. A week starts on Monday.
   */
  start: string;
}
/**
 * Every budget that is attached to a resource that the signed-in user may see, the most overrun first.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "BudgetHistoryReport".
 */
export interface BudgetHistoryReport {
  budgets: BudgetHistoryRow[];
  scope: "all" | "account" | "own";
  totals: BudgetHistoryTotals;
}
/**
 * A budget that is attached to a resource, and the resource's spending against it.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "BudgetHistoryRow".
 */
export interface BudgetHistoryRow {
  /**
   * All the spending since the budget was attached, or null without an absolute limit.
   */
  absoluteActual: number | null;
  /**
   * The limit of all the spending, or null for none.
   */
  absoluteLimit: number | null;
  absolutePercent: number | null;
  action: "block" | "warn";
  budgetId: number;
  budgetName: string;
  /**
   * The id of the budget's attachment to the resource.
   */
  constraintId: number;
  /**
   * When a limit was last reached.
   */
  exceededAt: string | null;
  /**
   * When it stops applying, or null for never.
   */
  expiresAt: string | null;
  /**
   * Whether the budget is enforced on the resource.
   */
  isActive: boolean;
  /**
   * Whether its duration has ended.
   */
  isExpired: boolean;
  /**
   * Whether it blocks charges to the resource now.
   */
  isLocked: boolean;
  /**
   * Whether the spending has reached either limit now.
   */
  isOver: boolean;
  period: "hour" | "day" | "week" | "month";
  /**
   * The spending in the current billing period.
   */
  periodicActual: number;
  /**
   * The limit of a billing period, or null for none.
   */
  periodicLimit: number | null;
  periodicPercent: number | null;
  /**
   * The last 12 billing periods, oldest first: fewer for a budget that was attached later. An hourly budget's are this month's, because older usage is kept by day.
   */
  periods: BudgetHistoryPeriod[];
  /**
   * How many of ``periods`` reached the periodic limit.
   */
  periodsOver: number;
  /**
   * The kind of resource, e.g. UserProfile, Account or LLMClient.
   */
  resourceKind: string;
  /**
   * Its name, e.g. a user's username, or empty for a deleted one.
   */
  resourceName: string;
  /**
   * When the budget began to apply to the resource.
   */
  startDate: string;
  unit: "cost" | "tokens";
  /**
   * When its warning was last sent.
   */
  warnedAt: string | null;
}
/**
 * The rows of a budget history, counted.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "BudgetHistoryTotals".
 */
export interface BudgetHistoryTotals {
  /**
   * The resources with a budget: the rows.
   */
  attached: number;
  /**
   * Those that a budget blocks now.
   */
  locked: number;
  /**
   * Those whose spending has reached a limit now.
   */
  overNow: number;
  /**
   * Those with a period that reached its limit.
   */
  withOverruns: number;
}
/**
 * One day's or week's requests of a class.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ClassProgressPeriod".
 */
export interface ClassProgressPeriod {
  /**
   * The students with a request in it.
   */
  activeStudents: number;
  /**
   * The manifests that were applied successfully.
   */
  manifestsApplied: number;
  /**
   * The failures that aren't the student's: an HTTP status of 500 or more, 402 (a budget) or 429.
   */
  platformErrors: number;
  /**
   * The prompts sent to an LLMClient or a Proxy, those that failed too.
   */
  prompts: number;
  /**
   * The requests refused for what they asked: an HTTP status of 400 to 499, but 402 and 429.
   */
  rejected: number;
  requests: number;
  /**
   * The period's first day. A week starts on Monday.
   */
  start: string;
}
/**
 * The query string of a class's progress.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ClassProgressQuery".
 */
export interface ClassProgressQuery {
  /**
   * The class's account, by id, or null for the signed-in user's own.
   */
  account?: number | null;
  /**
   * The last day. Today, in UTC, by default.
   */
  end?: string | null;
  granularity?: "day" | "week";
  /**
   * Whether to include the administrators.
   */
  includeAdministrators?: boolean;
  /**
   * Whether to include the accounts under it.
   */
  includeChildren?: boolean;
  /**
   * The first day. 30 days, or 12 weeks, by default.
   */
  start?: string | null;
}
/**
 * An account as a class: one row per student, those who haven't started first.
 *
 * ``journalEnabled`` says whether requests are being recorded. While they aren't, nothing new is counted.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ClassProgressReport".
 */
export interface ClassProgressReport {
  accountId: number;
  accountNumber: string;
  /**
   * The accounts under it, at any depth, that the signed-in user may see.
   */
  childAccounts: number;
  companyName: string;
  /**
   * The first day that a range may have: older requests are deleted.
   */
  earliest: string;
  end: string;
  granularity: "day" | "week";
  /**
   * How many days without a request make a student inactive.
   */
  inactiveAfterDays: number;
  /**
   * Whether the accounts' administrators are included.
   */
  includeAdministrators: boolean;
  /**
   * Whether the students of those accounts are included.
   */
  includeChildren: boolean;
  /**
   * Whether the journal is being written.
   */
  journalEnabled: boolean;
  /**
   * Every period of the range, oldest first.
   */
  periods: ClassProgressPeriod[];
  scope: "all" | "account" | "own";
  start: string;
  /**
   * The students: not started, unknown, inactive, then active, each by username.
   */
  students: StudentProgress[];
  totals: ClassProgressTotals;
}
/**
 * One student of a class.
 *
 * The counts, ``daysActive`` and ``cost`` are the range's; the rest is of any day.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "StudentProgress".
 */
export interface StudentProgress {
  accountId: number;
  /**
   * The account's company name.
   */
  companyName: string;
  /**
   * The cost of their LLM calls in the account, in USD.
   */
  cost: number;
  /**
   * When the user joined the account.
   */
  dateJoined: string;
  /**
   * The days of the range, in UTC, with a request.
   */
  daysActive: number;
  email: string;
  /**
   * Their first prompt in the journal, or null.
   */
  firstPrompt: string | null;
  /**
   * The student's first and last names, or empty.
   */
  fullName: string;
  /**
   * Whether the user has profiles in other accounts. The journal records the user, so their requests in every account are counted in each.
   */
  inOtherAccounts: boolean;
  /**
   * Whether the user administers the account.
   */
  isAccountAdmin: boolean;
  /**
   * Their latest request in the journal, or null.
   */
  lastActive: string | null;
  /**
   * When the user last signed in, or null if never.
   */
  lastLogin: string | null;
  /**
   * The LLMClients that they own now.
   */
  llmclients: number;
  /**
   * Those that are deployed now.
   */
  llmclientsDeployed: number;
  /**
   * The manifests that were applied successfully.
   */
  manifestsApplied: number;
  /**
   * The failures that aren't the student's: an HTTP status of 500 or more, 402 (a budget) or 429.
   */
  platformErrors: number;
  /**
   * The prompts sent to an LLMClient or a Proxy, those that failed too.
   */
  prompts: number;
  /**
   * The requests refused for what they asked: an HTTP status of 400 to 499, but 402 and 429.
   */
  rejected: number;
  requests: number;
  status: "not_started" | "active" | "inactive" | "unknown";
  /**
   * The student's profile id in the account, for their progress.
   */
  userProfileId: number;
  username: string;
}
/**
 * A class's students, and their requests, added up.
 *
 * A student who is in two of the report's accounts counts once here, though they have a row in each.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ClassProgressTotals".
 */
export interface ClassProgressTotals {
  active: number;
  /**
   * The students who own an LLMClient.
   */
  built: number;
  cost: number;
  /**
   * The students who own a deployed LLMClient.
   */
  deployed: number;
  inactive: number;
  llmclients: number;
  llmclientsDeployed: number;
  /**
   * The manifests that were applied successfully.
   */
  manifestsApplied: number;
  notStarted: number;
  /**
   * The failures that aren't the student's: an HTTP status of 500 or more, 402 (a budget) or 429.
   */
  platformErrors: number;
  /**
   * The students who have ever sent a prompt.
   */
  prompted: number;
  /**
   * The prompts sent to an LLMClient or a Proxy, those that failed too.
   */
  prompts: number;
  /**
   * The requests refused for what they asked: an HTTP status of 400 to 499, but 402 and 429.
   */
  rejected: number;
  requests: number;
  students: number;
  unknown: number;
}
/**
 * A Secret or a Smarter API key: never its value, nor any part of it.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "CredentialRow".
 */
export interface CredentialRow {
  accountId: number;
  companyName: string;
  createdAt: string;
  /**
   * The Secret's id, or the API key's public key id.
   */
  credentialId: string;
  /**
   * When it expires, or null for never.
   */
  expiresAt: string | null;
  kind: "secret" | "apikey";
  /**
   * When a use of it was last recorded, or null for never.
   */
  lastUsedAt: string | null;
  name: string;
  /**
   * Whether its owner may sign in.
   */
  ownerIsActive: boolean;
  /**
   * A Secret that is attached to a resource is neither never_used nor idle.
   */
  status: "expired" | "expiring" | "inactive" | "never_used" | "idle" | "ok";
  /**
   * How many resources a Secret is attached to; null for an API key.
   */
  usedBy: number | null;
  /**
   * Its owner's profile id, for the owner's detail.
   */
  userProfileId: number;
  username: string;
}
/**
 * The rows of a credentials report, counted by kind, and by status.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "CredentialTotals".
 */
export interface CredentialTotals {
  apiKeys: number;
  expired: number;
  expiring: number;
  idle: number;
  inactive: number;
  neverUsed: number;
  ok: number;
  secrets: number;
}
/**
 * The credentials of the users whom the signed-in user may see, those that need attention first.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "CredentialsReport".
 */
export interface CredentialsReport {
  credentials: CredentialRow[];
  /**
   * How soon a credential that is expiring expires.
   */
  expiringWithinDays: number;
  /**
   * How long ago an idle credential was last used.
   */
  idleAfterDays: number;
  scope: "all" | "account" | "own";
  totals: CredentialTotals;
}
/**
 * The failed requests of one account's users.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorAccount".
 */
export interface ErrorAccount {
  /**
   * The account's id, or null if nobody signed in.
   */
  accountId: number | null;
  accountNumber: string;
  companyName: string;
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * 402 and 429: a spent budget, or too many requests.
   */
  limits: number;
  /**
   * Any other 4xx, e.g. an invalid manifest.
   */
  rejected: number;
  /**
   * Every request, failed or not.
   */
  requests: number;
  /**
   * 500 or more: Smarter failed, or an LLM provider did.
   */
  server: number;
  /**
   * 401 and 403: not signed in, or not allowed.
   */
  signIn: number;
  /**
   * How many of its users had a request that failed.
   */
  users: number;
}
/**
 * The failed requests of one command of one kind of resource.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorCommand".
 */
export interface ErrorCommand {
  /**
   * The command, e.g. apply, or empty.
   */
  command: string;
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * 402 and 429: a spent budget, or too many requests.
   */
  limits: number;
  /**
   * Any other 4xx, e.g. an invalid manifest.
   */
  rejected: number;
  /**
   * Every request, failed or not.
   */
  requests: number;
  /**
   * 500 or more: Smarter failed, or an LLM provider did.
   */
  server: number;
  /**
   * 401 and 403: not signed in, or not allowed.
   */
  signIn: number;
  /**
   * Its errors by HTTP status, the most first.
   */
  statuses: ErrorStatusCount[];
  /**
   * The kind of resource, e.g. Guardrail, or empty.
   */
  thing: string;
}
/**
 * How many requests failed with one HTTP status.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorStatusCount".
 */
export interface ErrorStatusCount {
  errors: number;
  statusCode: number;
}
/**
 * A set of requests, and those that failed, by reason: the four :data:`ErrorGroup` counts add up to the errors.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorCounts".
 */
export interface ErrorCounts {
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * 402 and 429: a spent budget, or too many requests.
   */
  limits: number;
  /**
   * Any other 4xx, e.g. an invalid manifest.
   */
  rejected: number;
  /**
   * Every request, failed or not.
   */
  requests: number;
  /**
   * 500 or more: Smarter failed, or an LLM provider did.
   */
  server: number;
  /**
   * 401 and 403: not signed in, or not allowed.
   */
  signIn: number;
}
/**
 * The failed requests of a day, week, month or year.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorPeriod".
 */
export interface ErrorPeriod {
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * 402 and 429: a spent budget, or too many requests.
   */
  limits: number;
  /**
   * Any other 4xx, e.g. an invalid manifest.
   */
  rejected: number;
  /**
   * Every request, failed or not.
   */
  requests: number;
  /**
   * 500 or more: Smarter failed, or an LLM provider did.
   */
  server: number;
  /**
   * 401 and 403: not signed in, or not allowed.
   */
  signIn: number;
  /**
   * The period's first day. A week starts on Monday.
   */
  start: string;
}
/**
 * The failed requests of one user.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorUser".
 */
export interface ErrorUser {
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * 402 and 429: a spent budget, or too many requests.
   */
  limits: number;
  /**
   * Any other 4xx, e.g. an invalid manifest.
   */
  rejected: number;
  /**
   * Every request, failed or not.
   */
  requests: number;
  /**
   * 500 or more: Smarter failed, or an LLM provider did.
   */
  server: number;
  /**
   * 401 and 403: not signed in, or not allowed.
   */
  signIn: number;
  /**
   * The user's profile id, or null if nobody signed in.
   */
  userProfileId: number | null;
  /**
   * The user's name, or empty if nobody signed in.
   */
  username: string;
}
/**
 * The query string of the errors report.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorsQuery".
 */
export interface ErrorsQuery {
  /**
   * The last day. Today, in UTC, by default.
   */
  end?: string | null;
  granularity?: "day" | "week" | "month" | "year";
  kind?: "all" | "prompts" | "commands";
  /**
   * The first day. 30 days, 12 weeks, 12 months or 5 years by default.
   */
  start?: string | null;
}
/**
 * The requests of a range of days that failed, of those that the signed-in user may see.
 *
 * ``commands``, ``users`` and ``accounts`` have only the rows with an error, the most errors first, so their errors
 * add up to the totals', and their requests don't.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorsReport".
 */
export interface ErrorsReport {
  /**
   * For a superuser only: empty for anyone else.
   */
  accounts: ErrorAccount[];
  commands: ErrorCommand[];
  /**
   * The first day that a range may have: older requests are deleted.
   */
  earliest: string;
  end: string;
  granularity: "day" | "week" | "month" | "year";
  /**
   * Whether the journal is being written.
   */
  journalEnabled: boolean;
  kind: "all" | "prompts" | "commands";
  /**
   * Every period of the range, oldest first.
   */
  periods: ErrorPeriod[];
  scope: "all" | "account" | "own";
  start: string;
  totals: ErrorCounts;
  /**
   * With a row, for a superuser, for the requests of nobody.
   */
  users: ErrorUser[];
}
/**
 * A request that failed, and why: never its stack trace.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "FailedRequest".
 */
export interface FailedRequest {
  command: string;
  /**
   * When it was answered.
   */
  createdAt: string;
  /**
   * The error's class, e.g. SAMBrokerErrorNotFound, or a provider's type of error, or empty.
   */
  errorClass: string;
  /**
   * The key of its journal entry.
   */
  key: string;
  /**
   * What the caller was told, shortened, or empty. It may quote what the caller sent.
   */
  message: string;
  /**
   * Its resource's kind, or empty.
   */
  resourceKind: string;
  /**
   * Its resource's name, or empty.
   */
  resourceName: string;
  statusCode: number;
  thing: string;
  /**
   * Who sent it, by profile id, or null if nobody signed in.
   */
  userProfileId: number | null;
  /**
   * Who sent it, or empty if nobody signed in.
   */
  username: string;
}
/**
 * A page of the requests that failed, the newest first.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "FailedRequestsPage".
 */
export interface FailedRequestsPage {
  /**
   * The next page's before, or null on the last page.
   */
  nextCursor: string | null;
  requests: FailedRequest[];
  scope: "all" | "account" | "own";
}
/**
 * The query string of a page of the requests that failed.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "FailedRequestsQuery".
 */
export interface FailedRequestsQuery {
  /**
   * The nextCursor of the previous page. By default, the newest.
   */
  before?: string | null;
  /**
   * The last day. Today, in UTC, by default.
   */
  end?: string | null;
  /**
   * Only those that failed for this reason.
   */
  group?: ("sign_in" | "limits" | "rejected" | "server") | null;
  kind?: "all" | "prompts" | "commands";
  limit?: number;
  /**
   * The first day. 30 days by default.
   */
  start?: string | null;
}
/**
 * How long one command of one kind of resource took.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "LatencyCommand".
 */
export interface LatencyCommand {
  /**
   * The command, e.g. apply.
   */
  command: string;
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * Half of the requests took this long or less.
   */
  medianMs: number | null;
  /**
   * 95% of the requests took this long or less.
   */
  p95Ms: number | null;
  /**
   * 99% of the requests took this long or less.
   */
  p99Ms: number | null;
  /**
   * Every request, failed ones included.
   */
  requests: number;
  /**
   * The kind of resource, e.g. Guardrail.
   */
  thing: string;
  /**
   * Those that succeeded, and whose time isn't known, e.g. from before it was recorded.
   */
  untimed: number;
}
/**
 * How long the prompts that one LLM answered took.
 *
 * One that called several LLMs counts as the first one's.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "LatencyModel".
 */
export interface LatencyModel {
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * Half of the requests took this long or less.
   */
  medianMs: number | null;
  /**
   * The LLM, or empty if none was charged for, e.g. a prompt that was refused.
   */
  model: string;
  /**
   * 95% of the requests took this long or less.
   */
  p95Ms: number | null;
  /**
   * 99% of the requests took this long or less.
   */
  p99Ms: number | null;
  /**
   * The name of the Provider that answered, or empty if it isn't known.
   */
  provider: string;
  /**
   * Every request, failed ones included.
   */
  requests: number;
  /**
   * Those that succeeded, and whose time isn't known, e.g. from before it was recorded.
   */
  untimed: number;
}
/**
 * How long the requests of a day, week, month or year took.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "LatencyPeriod".
 */
export interface LatencyPeriod {
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * Half of the requests took this long or less.
   */
  medianMs: number | null;
  /**
   * 95% of the requests took this long or less.
   */
  p95Ms: number | null;
  /**
   * 99% of the requests took this long or less.
   */
  p99Ms: number | null;
  /**
   * Every request, failed ones included.
   */
  requests: number;
  /**
   * The period's first day. A week starts on Monday.
   */
  start: string;
  /**
   * Those that succeeded, and whose time isn't known, e.g. from before it was recorded.
   */
  untimed: number;
}
/**
 * The query string of the latency report.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "LatencyQuery".
 */
export interface LatencyQuery {
  /**
   * The last day. Today, in UTC, by default.
   */
  end?: string | null;
  granularity?: "day" | "week" | "month" | "year";
  kind?: "prompts" | "commands";
  /**
   * The first day. 30 days, 12 weeks, 12 months or 5 years by default.
   */
  start?: string | null;
}
/**
 * How long the requests of a range of days took, of those that the signed-in user may see.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "LatencyReport".
 */
export interface LatencyReport {
  /**
   * The slowest first. Empty for a report of prompts.
   */
  commands: LatencyCommand[];
  /**
   * The first day that a range may have: older requests are deleted.
   */
  earliest: string;
  end: string;
  granularity: "day" | "week" | "month" | "year";
  /**
   * Whether the journal is being written.
   */
  journalEnabled: boolean;
  kind: "prompts" | "commands";
  /**
   * The slowest first. Empty for a report of commands.
   */
  models: LatencyModel[];
  /**
   * Every period of the range, oldest first.
   */
  periods: LatencyPeriod[];
  /**
   * The slowest first, by their 95th percentile.
   */
  resources: LatencyResource[];
  scope: "all" | "account" | "own";
  /**
   * The slowest requests, failed ones included.
   */
  slowest: SlowRequest[];
  start: string;
  totals: LatencyTimes;
}
/**
 * How long the requests to one resource took.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "LatencyResource".
 */
export interface LatencyResource {
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * The resource's kind, e.g. llmclient, or empty for requests that name none.
   */
  kind: string;
  /**
   * Half of the requests took this long or less.
   */
  medianMs: number | null;
  /**
   * Its name, or empty for a deleted one.
   */
  name: string;
  /**
   * 95% of the requests took this long or less.
   */
  p95Ms: number | null;
  /**
   * 99% of the requests took this long or less.
   */
  p99Ms: number | null;
  /**
   * Every request, failed ones included.
   */
  requests: number;
  /**
   * Its id, or null for a deleted one.
   */
  resourceId: number | null;
  /**
   * Those that succeeded, and whose time isn't known, e.g. from before it was recorded.
   */
  untimed: number;
}
/**
 * One of the slowest requests: never what its user, or an LLM, wrote.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "SlowRequest".
 */
export interface SlowRequest {
  command: string;
  /**
   * When it was answered.
   */
  createdAt: string;
  durationMs: number;
  /**
   * The key of its journal entry.
   */
  key: string;
  /**
   * The LLM that answered, or empty.
   */
  model: string;
  /**
   * Its resource's kind, or empty.
   */
  resourceKind: string;
  /**
   * Its resource's name, or empty.
   */
  resourceName: string;
  statusCode: number;
  thing: string;
  /**
   * Who sent it, or empty if nobody signed in.
   */
  username: string;
}
/**
 * How long a set of requests took.
 *
 * The times are of the requests that succeeded and have one: ``requests`` less ``errors`` less ``untimed``. A refused
 * request is answered at once, so counting it would make a failing service look fast. Each time is a request's own,
 * by the nearest-rank method, never an average of two, and null if there is none.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "LatencyTimes".
 */
export interface LatencyTimes {
  /**
   * Those that failed, with an HTTP status of 400 or more.
   */
  errors: number;
  /**
   * Half of the requests took this long or less.
   */
  medianMs: number | null;
  /**
   * 95% of the requests took this long or less.
   */
  p95Ms: number | null;
  /**
   * 99% of the requests took this long or less.
   */
  p99Ms: number | null;
  /**
   * Every request, failed ones included.
   */
  requests: number;
  /**
   * Those that succeeded, and whose time isn't known, e.g. from before it was recorded.
   */
  untimed: number;
}
/**
 * A resource that the user owns, with its own lifetime usage.
 *
 * A resource's usage is every call that used it, whoever made it, so the resources don't add up to the user's.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "OwnedResource".
 */
export interface OwnedResource {
  completionTokens: number;
  /**
   * The cost of the tokens, in USD, at Smarter's LLM prices.
   */
  cost: number;
  createdAt: string;
  /**
   * The resource's model, e.g. LLMClient, Secret or SmarterAuthToken.
   */
  kind: string;
  name: string;
  promptTokens: number;
  /**
   * The LLM calls.
   */
  requests: number;
  /**
   * The resource's id, or null for one whose id isn't a number, e.g. a Smarter API key.
   */
  resourceId: number | null;
  totalTokens: number;
  updatedAt: string;
}
/**
 * A student's failed requests of one kind of resource, command and HTTP status.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "StudentFailure".
 */
export interface StudentFailure {
  /**
   * The command, e.g. apply or prompt.
   */
  command: string;
  requests: number;
  statusCode: number;
  /**
   * The kind of resource, e.g. LLMClient.
   */
  thing: string;
}
/**
 * One of a student's milestones.
 *
 * It may be reached without a known time, e.g. a deployment from the web console, which isn't journaled.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "StudentMilestone".
 */
export interface StudentMilestone {
  milestone: "joined" | "first_request" | "first_manifest" | "first_prompt" | "first_llmclient" | "first_deployment";
  reached: boolean;
  reachedAt: string | null;
}
/**
 * One day's or week's requests of a student.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "StudentProgressPeriod".
 */
export interface StudentProgressPeriod {
  /**
   * The manifests that were applied successfully.
   */
  manifestsApplied: number;
  /**
   * The failures that aren't the student's: an HTTP status of 500 or more, 402 (a budget) or 429.
   */
  platformErrors: number;
  /**
   * The prompts sent to an LLMClient or a Proxy, those that failed too.
   */
  prompts: number;
  /**
   * The requests refused for what they asked: an HTTP status of 400 to 499, but 402 and 429.
   */
  rejected: number;
  requests: number;
  /**
   * The period's first day. A week starts on Monday.
   */
  start: string;
}
/**
 * The query string of a student's progress.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "StudentProgressQuery".
 */
export interface StudentProgressQuery {
  /**
   * The last day. Today, in UTC, by default.
   */
  end?: string | null;
  granularity?: "day" | "week";
  /**
   * The first day. 30 days, or 12 weeks, by default.
   */
  start?: string | null;
}
/**
 * One student's progress: never what they, or an LLM, wrote.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "StudentProgressReport".
 */
export interface StudentProgressReport {
  /**
   * The first day that a range may have: older requests are deleted.
   */
  earliest: string;
  end: string;
  /**
   * The range's failed requests, the most first.
   */
  failures: StudentFailure[];
  granularity: "day" | "week";
  /**
   * How many days without a request make a student inactive.
   */
  inactiveAfterDays: number;
  /**
   * Whether the journal is being written.
   */
  journalEnabled: boolean;
  milestones: StudentMilestone[];
  /**
   * Every period of the range, oldest first.
   */
  periods: StudentProgressPeriod[];
  /**
   * The resources that the student owns, by kind and name.
   */
  resources: OwnedResource[];
  scope: "all" | "account" | "own";
  start: string;
  student: StudentProgress;
}
/**
 * The query string of a user's detail.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "UserDetailQuery".
 */
export interface UserDetailQuery {
  /**
   * The range's last day, or null for today.
   */
  end?: string | null;
  /**
   * The range's first day, or null for the last 12 months. Its month is reported whole.
   */
  start?: string | null;
}
/**
 * One user: who they are, their usage by month, and the resources that they own.
 *
 * ``lifetime`` is their usage since they joined the account, and ``totals`` the months' usage, added up.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "UserDetailReport".
 */
export interface UserDetailReport {
  accountId: number;
  accountNumber: string;
  companyName: string;
  /**
   * When the user joined the account.
   */
  dateJoined: string;
  email: string;
  /**
   * The report's last day.
   */
  end: string;
  /**
   * The user's first and last names, or empty.
   */
  fullName: string;
  /**
   * Whether the user administers the account.
   */
  isAccountAdmin: boolean;
  /**
   * Whether the user may sign in.
   */
  isActive: boolean;
  /**
   * When the user last signed in, or null if never.
   */
  lastLogin: string | null;
  lifetime: UserUsageTotals;
  /**
   * The usage of each month of the range, oldest first.
   */
  months: UserUsageMonth[];
  /**
   * The resources that the user owns, by kind and name.
   */
  resources: OwnedResource[];
  scope: "all" | "account" | "own";
  /**
   * The first day of the report's first month.
   */
  start: string;
  totals: UserUsageTotals;
  userProfileId: number;
  username: string;
}
