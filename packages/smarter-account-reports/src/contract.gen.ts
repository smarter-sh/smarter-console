/**
 * The account reports api contract: generated from contract/account-reports.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the account reports: the user list, the account choices, a user's detail, the account summary and an account's detail. Generated from smarter.apps.account.api.web.reports.contract; do not edit.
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
