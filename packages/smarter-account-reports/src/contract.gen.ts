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
 * Something that a user of an account did recently: one command, such as applying a manifest or sending a prompt.
 *
 * An ``AccountDetailReport`` has the latest 10, from the Smarter Journal. They are the same entries that the Recent
 * Activity list of the web console's dashboard shows.
 *
 * **Fields**
 *
 * - ``username``: who did it, or null if nobody was signed in.
 * - ``command`` and ``thing``: what was done, and to which kind of resource, e.g. ``apply`` and ``Plugin``.
 * - ``statusCode``: the HTTP status of the response. From 400, the command failed.
 * - ``totalTokens``: the tokens that a prompt used. It is null for anything else, and for a prompt whose usage
 *   wasn't reported.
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
 * An account that the Account filter of a report suggests while the user types.
 *
 * An ``AccountChoices`` response has them. The filter itself takes a part of the ``companyName``. ``accountId`` and
 * ``accountNumber`` identify the account for the reports about a single account, and tell apart two accounts with
 * similar names.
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
 * The accounts that the Account filter suggests: the response of ``GET /api/web/account/reports/accounts/``.
 *
 * ``query`` is the text that was typed. A client that sends a request for each keystroke can compare it with the
 * current text, and ignore a response that arrives late. ``accounts`` has at most 20 accounts whose company name
 * contains the text, by company name, of those that the signed-in user may see.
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
 * The query string of the account suggestions, ``GET /api/web/account/reports/accounts/``.
 *
 * ``q`` is any part of a company name, in upper or lower case. If it is empty, the response has the first accounts
 * by name.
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
 * The query string of an account's report, ``GET /api/web/account/reports/account/<accountId>/``: the range of days.
 *
 * It is the same as for a user's report. Without a ``start``, the report covers the last 12 months, and without an
 * ``end``, it ends today. The first month is always reported from its first day.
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
 * One account: its settings, its users and resources, its recent activity, and its usage by month.
 *
 * An account is a group of users who belong together: a company, a functional area such as Finance, a class section,
 * or any other organizational unit. The report shows whether that group works with the platform, what it has built,
 * and what it costs. ``companyName`` is the name of the group.
 *
 * It is the response of ``GET /api/web/account/reports/account/<accountId>/``, which the web console requests when
 * someone opens an account in the account summary. The usage is every LLM call that was charged to the account, from
 * any of its users.
 *
 * **Fields**
 *
 * - ``isActive``: whether the account is active. ``isDefaultAccount``: whether it is the organization's default
 *   account.
 * - ``parent``: the company name of the account above it, or null.
 * - ``users``: how many users it has. ``lastLogin``: when one of them last signed in, or null if none ever did.
 * - ``lastActivity``: the account's last LLM call or its users' last sign-in, whichever is later, or null if there
 *   is neither.
 * - ``pendingDeployments``: how many of its LLMClients aren't deployed.
 * - ``resources``: how many resources of each kind its users own.
 * - ``activity``: the latest commands of its users, the newest first. ``journalEnabled`` says whether commands are
 *   being recorded. While they aren't, nothing new is added.
 * - ``start`` and ``end``: the range of the report. ``totals`` is the usage in the range, and ``months`` that of
 *   each month, the oldest first.
 * - ``lifetime``: the usage since the account was created, whatever the range.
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
 * The usage of LLMs, added up: how many calls there were, how many tokens they used, and what they cost.
 *
 * The account reports use it for a user, an account, a month or a whole report, and several of their rows have these
 * fields themselves. The sums include every call that was charged, whether it came from an LLMClient, a Proxy or a
 * Guardrail.
 *
 * **Fields**
 *
 * - ``requests``: the number of LLM calls. One prompt can cause several.
 * - ``promptTokens``, ``completionTokens`` and ``totalTokens``: the tokens that were sent to the LLMs, those that
 *   they generated, and both.
 * - ``cost``: the cost of the tokens in USD, at the prices that the platform has for the LLMs.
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
 * The usage of a user, or of an account, in one calendar month.
 *
 * It is one of the ``months`` of a ``UserDetailReport`` or an ``AccountDetailReport``. A month without usage is
 * included with zeros. ``start`` and ``end`` are its first and last day. In the current month, the ``end`` is the
 * last day of the report, so the month isn't complete.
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
 * How many resources of one kind the users of an account own.
 *
 * An ``AccountDetailReport`` has one for every kind of resource, including the kinds with a ``count`` of 0. ``kind``
 * is e.g. ``LLMClient``, ``Secret`` or ``SmarterAuthToken``, which is a Smarter API key.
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
 * The query string of the account summary, ``GET /api/web/account/reports/account-summary/``.
 *
 * ``month`` is the month to report, as ``YYYY-MM``. The default is the current month, in UTC. ``account`` limits the
 * report to the accounts whose company name contains the text, in upper or lower case.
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
 * Every account that the signed-in user may see, with its usage in one month.
 *
 * It is the response of ``GET /api/web/account/reports/account-summary/``, and shows which accounts are in use and
 * what each costs. A user who is neither a superuser nor an account administrator gets a report without accounts.
 *
 * **Fields**
 *
 * - ``scope``: which accounts the report has: ``all`` for a superuser, or ``account`` for the administrator of one.
 * - ``month``: the month, as ``YYYY-MM``. ``start`` and ``end`` are its first and last day.
 * - ``account``: the text that the company names had to contain, or null if they weren't filtered.
 * - ``users`` and ``totals``: the users and the usage of all of the ``accounts``, which are sorted by company name.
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
 * One account of the account summary, with its users and its usage in the month.
 *
 * An account can stand for a company, a functional area such as Finance, a class section, or any other group of
 * users. Each row therefore says how much one such group uses the platform. ``companyName`` is the name of the
 * group.
 *
 * An ``AccountSummaryReport`` has one for each account that the signed-in user may see. The usage is every LLM call
 * that was charged to the account, from any of its users.
 *
 * **Fields**
 *
 * - ``isActive``: whether the account is active.
 * - ``lastActivity``: the account's last LLM call or its users' last sign-in, whichever is later. It can be in any
 *   month, not only the one that the report is about, and is null if there is neither.
 * - ``users``: how many users the account has now.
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
 * One user of an account in the user list, with their usage in that account since they joined it.
 *
 * It stands for the user's membership of the account, such as an employee of a company or a student of a class
 * section.
 *
 * An ``AccountUsersBand`` has one for each user of the account. Someone who belongs to several accounts is in the
 * band of each, with the usage of that account only.
 *
 * **Fields**
 *
 * - ``userProfileId``: identifies the user in this account. The user's own report is at
 *   ``/api/web/account/reports/user/<userProfileId>/``.
 * - ``fullName``: the first and last name. It is empty if the user hasn't given one.
 * - ``isActive``: whether the user can sign in.
 * - ``isAccountAdmin``: whether the user administers this account.
 * - ``dateJoined``: when the user joined this account.
 * - ``lastLogin``: when the user last signed in to the platform, or null if they never did.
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
 * One account of the user list, with its users and the sum of their usage.
 *
 * An account is a group of users who belong together, such as a company, a functional area or a class section, and
 * ``companyName`` is the name of that group.
 *
 * An ``AccountUsersReport`` groups the users by account, and this is one of the groups. An account that has no users
 * is left out.
 *
 * ``isActive`` is about the account: the Providers of an inactive one answer no prompts. ``totals`` is the lifetime
 * usage of all of its ``users``, who are sorted by username.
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
 * The query string of the user list, ``GET /api/web/account/reports/users/``.
 *
 * ``account`` limits the list to the accounts whose company name contains the text, in upper or lower case. Without
 * it, the list has every account that the signed-in user may see.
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
 * The user list: every user that the signed-in user may see, grouped by account, with their usage.
 *
 * It is the response of ``GET /api/web/account/reports/users/``, and shows who has access, who still signs in, and
 * what each user has spent since they joined.
 *
 * **Fields**
 *
 * - ``scope``: whose users the report has: ``all`` for a superuser, ``account`` for the administrator of an account,
 *   or ``own`` for any other user, who sees only themselves.
 * - ``account``: the text that the company names had to contain, from the ``AccountUsersQuery``. It is null if they
 *   weren't filtered.
 * - ``users``: how many users the report has. Someone who is in two of the accounts counts twice.
 * - ``totals``: the usage of all of them.
 * - ``accounts``: the groups, by company name.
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
 * What a resource spent in one billing period of its budget, compared with the budget's limit.
 *
 * The ``periods`` of a ``BudgetHistoryRow`` are these. The limit is the current one, even for an earlier period in
 * which it was different.
 *
 * **Fields**
 *
 * - ``start``: the beginning of the period. A week starts on Monday.
 * - ``actual``: what was spent, in the budget's unit: USD or tokens. In the period in which the budget was attached,
 *   it counts from that moment.
 * - ``percent``: the spending as a percentage of the periodic limit, or null if the budget has no such limit.
 * - ``isOver``: whether the spending reached the periodic limit.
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
 * Every budget that is attached to a resource, with its spending in the last billing periods.
 *
 * It is the response of ``GET /api/web/account/reports/budget-history/``. An administrator uses it to see which
 * budgets are too small, and who is close to being blocked. It has the resources that the signed-in user may see,
 * according to its ``scope``.
 *
 * ``budgets`` has first those whose spending has reached a limit now, and then those that reached it in the most
 * periods. ``totals`` counts them.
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
 * A budget that is attached to a resource, and what the resource has spent against it, now and in earlier periods.
 *
 * A budget limits what something may spend on LLMs: for example, 5 USD a month for each student of a class, or a
 * million tokens a day for a public LLMClient.
 *
 * A ``BudgetHistoryReport`` has one for each attachment. A budget that is attached to three users has three rows,
 * because each user spends separately.
 *
 * **Fields**
 *
 * - ``constraintId``: identifies the attachment of the budget to the resource.
 * - ``resourceKind`` and ``resourceName``: what the budget limits, e.g. a ``UserProfile`` and its username. The name
 *   is empty for a resource that was deleted.
 * - ``period``, ``unit`` and ``action``: the length of a billing period; what the limits measure, ``cost`` in USD or
 *   ``tokens``; and what happens at a limit, ``block`` or ``warn``.
 * - ``startDate`` and ``expiresAt``: when the budget began to apply to the resource, and when it stops, or null if
 *   it doesn't.
 * - ``isActive``, ``isExpired`` and ``isLocked``: whether the budget is enforced, whether its time is over, and
 *   whether it is blocking charges at this moment.
 * - ``periodicLimit``, ``periodicActual`` and ``periodicPercent``: the limit of one billing period, the spending in
 *   the current one, and the percentage. The limit and the percentage are null if there is no such limit.
 * - ``absoluteLimit``, ``absoluteActual`` and ``absolutePercent``: the same for all of the spending since the budget
 *   was attached. All are null without an absolute limit.
 * - ``isOver``: whether the spending has reached either limit now.
 * - ``warnedAt`` and ``exceededAt``: when a warning was last sent, and when a limit was last reached. Each is null
 *   if it never happened.
 * - ``periods`` and ``periodsOver``: the last 12 billing periods, the oldest first, and how many of them reached the
 *   periodic limit. There are fewer for a budget that was attached later. An hourly budget has only those of the
 *   current month, because older usage is kept by day.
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
 * The rows of a budget history, counted by how their spending stands.
 *
 * It is the ``totals`` of a ``BudgetHistoryReport``. A row can be in more than one count.
 *
 * **Fields**
 *
 * - ``attached``: all rows, one for each resource that has a budget.
 * - ``overNow``: those whose spending has reached a limit now.
 * - ``locked``: those that a budget is blocking now.
 * - ``withOverruns``: those with at least one period that reached the periodic limit.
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
 * What a class did on one day or in one week of a progress report.
 *
 * The ``periods`` of a ``ClassProgressReport`` are these, one for every day or week of the range, including those
 * without requests. ``start`` is the period's first day. A week starts on Monday. ``activeStudents`` is how many
 * students sent at least one request in the period.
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
 * The query string of a class's progress, ``GET /api/web/account/reports/class-progress/``.
 *
 * The range and the ``granularity`` are the same as for a student's progress.
 *
 * **Fields**
 *
 * - ``account``: the id of the account that is the class. By default, it is the signed-in user's own.
 * - ``includeChildren``: whether to add the students of the accounts under it. It has an effect only for a
 *   superuser, because an administrator sees only their own account.
 * - ``includeAdministrators``: whether to add the accounts' administrators, who aren't students.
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
 * The progress of a class: one row for each student, and the class as a whole.
 *
 * An account can stand for any group of users. This report is for one that stands for a class section, such as
 * Biology 101, Section 2, whose users are its students. It works for any other account too, such as a team that is
 * learning to use Smarter.
 *
 * It is the response of ``GET /api/web/account/reports/class-progress/``. An instructor uses it to find the students
 * who haven't started or have stopped, who come first in the list. A user who isn't an administrator sees only
 * themselves.
 *
 * Inactive users and test users are left out, and so are the account's administrators, unless the
 * ``ClassProgressQuery`` asks for them.
 *
 * **Fields**
 *
 * - ``childAccounts``: how many accounts there are under this one that the signed-in user may see.
 *   ``includeChildren`` says whether their students are in the report.
 * - ``earliest``: the first day that a range can include. Older requests have been deleted.
 * - ``journalEnabled``: whether requests are being recorded. While they aren't, nothing new is counted, and a
 *   student without any earlier activity is ``unknown``.
 * - ``inactiveAfterDays``: the number of days without a request after which a student counts as inactive.
 * - ``periods``: each day or week of the range, the oldest first.
 * - ``students``: those who haven't started, then the unknown, the inactive and the active ones, each group by
 *   username.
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
 * One student of a class: whether they have started, when they were last active, and how much they did.
 *
 * A ``ClassProgressReport`` has one row for each student, and a ``StudentProgressReport`` has that of its student.
 * The numbers of requests, ``daysActive`` and ``cost`` are for the range of the report. Everything else is as it is
 * now.
 *
 * **Fields**
 *
 * - ``userProfileId``: identifies the student in the account. Their own report is at
 *   ``/api/web/account/reports/student-progress/<userProfileId>/``.
 * - ``inOtherAccounts``: whether the user also belongs to other accounts. The journal records who sent a request but
 *   not for which account, so their requests in all of their accounts are counted here.
 * - ``status``: ``active`` if they sent a request in the last 7 days, ``inactive`` if they did something but not in
 *   those days, ``not_started`` if they have done nothing, or ``unknown`` if nothing is recorded because the journal
 *   isn't being written.
 * - ``lastLogin``, ``firstPrompt`` and ``lastActive``: their last sign-in, and their first prompt and last request
 *   in the journal. Each is null if there is none.
 * - ``daysActive``: the number of days, in UTC, on which they sent a request.
 * - ``llmclients`` and ``llmclientsDeployed``: the LLMClients that they own, and how many of those are deployed.
 * - ``cost``: the cost of their LLM calls in this account, in USD.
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
 * A whole class in numbers: how many students there are, how far they have come, and how much they did.
 *
 * It is the ``totals`` of a ``ClassProgressReport``. A student who is in two of the accounts of the report has two
 * rows, but is counted once here, with the status that is the furthest along. Their LLMClients and their cost are
 * those of both rows.
 *
 * **Fields**
 *
 * - ``students``: the number of students. ``notStarted``, ``active``, ``inactive`` and ``unknown`` divide them by
 *   status.
 * - ``prompted``: how many have ever sent a prompt.
 * - ``built`` and ``deployed``: how many own an LLMClient, and how many own one that is deployed.
 * - ``llmclients`` and ``llmclientsDeployed``: the number of LLMClients that the students own, and how many of those
 *   are deployed.
 * - ``cost``: the cost of their LLM calls in the range of the report, in USD.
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
 * A Secret or a Smarter API key: who owns it, when it was last used, and when it expires.
 *
 * Its value is never included.
 *
 * A Secret is something confidential that Smarter keeps for its owner, such as the password of a database or the API
 * key of an LLM provider. A Smarter API key lets a program use Smarter as its owner. Either gives access to whoever
 * has it, so an old one that nobody uses is a risk.
 *
 * A ``CredentialsReport`` has one for each credential.
 *
 * **Fields**
 *
 * - ``kind``: ``secret`` or ``apikey``.
 * - ``credentialId``: the id of the Secret, or the key id of the API key, which is public.
 * - ``userProfileId`` and ``username``: the owner. ``ownerIsActive`` is whether they can still sign in. The
 *   credential of someone who can't may no longer be needed.
 * - ``lastUsedAt``: when a use of it was last recorded, or null if none was. Not every use is: a Proxy that reads a
 *   Secret doesn't record it.
 * - ``expiresAt``: when it expires, or null if it doesn't.
 * - ``usedBy``: the number of resources to which a Secret is attached. It is null for an API key.
 * - ``status``: the first of these that applies: ``expired``; ``expiring``, within 30 days; ``inactive``;
 *   ``never_used``; ``idle``, not used for 90 days; or ``ok``. A Secret that is attached to a resource is neither
 *   ``never_used`` nor ``idle``.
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
 * The rows of a credentials report, counted by kind and by status.
 *
 * It is the ``totals`` of a ``CredentialsReport``. ``secrets`` and ``apiKeys`` add up to the number of rows, and so
 * do the other six, because each credential has one status. ``CredentialRow`` describes the statuses.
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
 * Every Secret and Smarter API key of the users whom the signed-in user may see, with those that need attention first.
 *
 * It is the response of ``GET /api/web/account/reports/credentials/``. An administrator uses it to find the
 * credentials that expire soon, and those that can be deleted because nobody uses them. The value of a credential is
 * never included.
 *
 * ``credentials`` is sorted by status, then by owner, name and kind. ``expiringWithinDays`` and ``idleAfterDays``
 * are the numbers of days that decide whether a credential is ``expiring`` or ``idle``.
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
 * How many requests of the users of one account failed.
 *
 * The ``accounts`` of an ``ErrorsReport`` are these, the most errors first. Only a superuser gets them, and an
 * account without errors isn't in the list. ``users`` is how many of the account's users had a request that failed.
 * In the row for the requests that nobody was signed in for, ``accountId`` is null.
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
 * How many requests of one command failed, such as applying a Guardrail.
 *
 * The ``commands`` of an ``ErrorsReport`` are these, the most errors first. A command without errors isn't in the
 * list. ``command`` is e.g. ``apply``, and ``thing`` the kind of resource, e.g. ``Guardrail``. Both can be empty.
 * ``statuses`` divides the errors by HTTP status.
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
 * How many requests of a command failed with one HTTP status, such as 404.
 *
 * An ``ErrorCommand`` has one for each status that occurred, the most frequent first. It shows what a count like
 * ``rejected`` consists of.
 *
 * This interface was referenced by `SmarterAccountReportsApiContract`'s JSON-Schema
 * via the `definition` "ErrorStatusCount".
 */
export interface ErrorStatusCount {
  errors: number;
  statusCode: number;
}
/**
 * A set of requests, and how many of them failed, by reason.
 *
 * The errors report uses these fields for all of its requests, and for those of each period, command, user and
 * account. ``requests`` is all of them, failed or not. ``errors`` is those with an HTTP status of 400 or more, and
 * is the sum of the other four:
 *
 * - ``signIn``: the caller wasn't signed in, or wasn't allowed to do it (401 and 403).
 * - ``limits``: a budget was spent, or there were too many requests (402 and 429).
 * - ``rejected``: any other 4xx, such as an invalid manifest or a resource that doesn't exist.
 * - ``server``: 500 or more, a failure of Smarter or of an LLM provider.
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
 * How many requests failed on one day, or in one week, month or year.
 *
 * The ``periods`` of an ``ErrorsReport`` are these, one for each period of the range, including those without
 * requests. ``start`` is the period's first day. A week starts on Monday.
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
 * How many requests of one user failed.
 *
 * The ``users`` of an ``ErrorsReport`` are these, the most errors first. A user without errors isn't in the list. In
 * a superuser's report, one row can be for the requests that nobody was signed in for: its ``userProfileId`` is null
 * and its ``username`` is empty.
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
 * The query string of the errors report, ``GET /api/web/account/reports/errors/``.
 *
 * ``kind`` is ``all``, ``prompts`` or ``commands``. ``granularity`` is the length of a period: ``day``, ``week``,
 * ``month`` or ``year``. Without a ``start``, the report covers 30 days, 12 weeks, 12 months or 5 years, and without
 * an ``end``, it ends today, in UTC.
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
 * How many requests failed in a range of days, and why: by period, by command, by user and by account.
 *
 * It is the response of ``GET /api/web/account/reports/errors/``. ``FailedRequestsPage`` has the same requests one
 * by one. The report has the requests that the signed-in user may see, according to its ``scope``.
 *
 * ``commands``, ``users`` and ``accounts`` have only rows with at least one error, the most errors first. Their
 * ``errors`` therefore add up to those of the ``totals``, but their ``requests`` don't.
 *
 * **Fields**
 *
 * - ``kind``: which requests the report covers: ``all``, ``prompts``, which wait for an LLM, or ``commands``, which
 *   are the others.
 * - ``earliest``: the first day that a range can include. Older requests have been deleted.
 * - ``journalEnabled``: whether requests are being recorded. While they aren't, nothing new is counted.
 * - ``periods``: each day, week, month or year of the range, as ``granularity`` says, the oldest first.
 * - ``users``: for a superuser, with a row for the requests that nobody was signed in for.
 * - ``accounts``: always empty for anyone but a superuser.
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
 * A request that failed: what was requested, by whom, and what the caller was told.
 *
 * The ``requests`` of a ``FailedRequestsPage`` are these. It never contains a stack trace.
 *
 * **Fields**
 *
 * - ``key``: identifies the request's entry in the Smarter Journal.
 * - ``createdAt``: when the request was answered.
 * - ``userProfileId`` and ``username``: who sent it. The id is null and the name is empty if nobody was signed in.
 * - ``command`` and ``thing``: what was done, and to which kind of resource, e.g. ``apply`` and ``Guardrail``.
 * - ``resourceKind`` and ``resourceName``: the resource, or empty if it isn't known.
 * - ``statusCode``: the HTTP status of the response, 400 or more.
 * - ``errorClass``: the type of error, e.g. ``SAMBrokerErrorNotFound`` or a type that an LLM provider has defined.
 *   It can be empty.
 * - ``message``: what the caller was told, shortened, or empty. It can quote what the caller sent, so treat it as
 *   private.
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
 * One page of the requests that failed, the newest first.
 *
 * It is the response of ``GET /api/web/account/reports/failed-requests/``. The errors report counts the failures,
 * and this one lists them. It has the requests that the signed-in user may see, according to its ``scope``.
 *
 * To get the next page, send the same query again with ``nextCursor`` as its ``before``. ``nextCursor`` is null on
 * the last page.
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
 * The query string of the list of failed requests, ``GET /api/web/account/reports/failed-requests/``.
 *
 * **Fields**
 *
 * - ``kind``: ``all``, ``prompts``, which wait for an LLM, or ``commands``, which are the others.
 * - ``group``: only the requests that failed for one reason: ``sign_in`` (401 and 403), ``limits`` (402 and 429),
 *   ``rejected`` (any other 4xx) or ``server`` (500 or more).
 * - ``start`` and ``end``: the range of days. The default is the last 30 days, up to today, in UTC.
 * - ``before``: the ``nextCursor`` of the previous page. Without it, the page has the newest requests.
 * - ``limit``: the number of requests on the page: 50 by default, and at most 200.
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
 * How long one command took for one kind of resource, such as applying a Guardrail.
 *
 * The ``commands`` of a ``LatencyReport`` are these, the slowest first. ``command`` is e.g. ``apply``, and ``thing``
 * the kind of resource, e.g. ``Guardrail``. A report of prompts has none.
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
 * How long the prompts took that one LLM answered, including the time that Smarter itself needed.
 *
 * The ``models`` of a ``LatencyReport`` are these, the slowest first. A report of commands has none. A prompt can
 * call several LLMs, in which case it counts only for the first.
 *
 * **Fields**
 *
 * - ``model``: the name of the LLM. It is empty in the row for the prompts that weren't charged to any, such as
 *   those that were refused.
 * - ``provider``: the name of the Provider that answered, or empty if it isn't known.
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
 * How long the requests of one day, week, month or year took.
 *
 * The ``periods`` of a ``LatencyReport`` are these, one for each period of the range, including those without
 * requests. ``start`` is the period's first day. A week starts on Monday.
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
 * The query string of the latency report, ``GET /api/web/account/reports/latency/``.
 *
 * ``kind`` is ``prompts`` or ``commands``. ``granularity`` is the length of a period: ``day``, ``week``, ``month``
 * or ``year``. Without a ``start``, the report covers 30 days, 12 weeks, 12 months or 5 years, and without an
 * ``end``, it ends today, in UTC.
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
 * How long requests took in a range of days: by period, by resource, by command and by LLM, with the slowest ones.
 *
 * It is the response of ``GET /api/web/account/reports/latency/``. It covers either the prompts, which wait for an
 * LLM, or the other commands, as ``kind`` says. A prompt takes seconds and a command milliseconds, so the two are
 * never combined. The report has the requests that the signed-in user may see, according to its ``scope``.
 *
 * **Fields**
 *
 * - ``earliest``: the first day that a range can include. Older requests have been deleted.
 * - ``journalEnabled``: whether requests are being recorded. While they aren't, nothing new is counted.
 * - ``totals``: the times of all requests of the range.
 * - ``periods``: the times by day, week, month or year, as ``granularity`` says, the oldest first.
 * - ``resources``, ``commands`` and ``models``: the times by resource, by command and by LLM. Each list is sorted by
 *   the 95th percentile, the slowest first. ``commands`` is empty for prompts, and ``models`` for commands.
 * - ``slowest``: the slowest single requests.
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
 * How long the requests to one resource took, such as an LLMClient or a Proxy.
 *
 * The ``resources`` of a ``LatencyReport`` are these, the slowest first.
 *
 * **Fields**
 *
 * - ``kind``: the kind of resource, in lower case, e.g. ``llmclient``. It is empty in the row for the requests that
 *   name no resource.
 * - ``resourceId`` and ``name``: the resource. The id is null and the name is empty if it was deleted.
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
 * One of the slowest requests of a latency report: what was requested, by whom, and how long it took.
 *
 * The ``slowest`` list of a ``LatencyReport`` has at most 20, including requests that failed. It never contains what
 * the user or an LLM wrote.
 *
 * **Fields**
 *
 * - ``key``: identifies the request's entry in the Smarter Journal.
 * - ``createdAt``: when the request was answered. ``durationMs``: how long that took, in milliseconds.
 * - ``command`` and ``thing``: what was done, and to which kind of resource, e.g. ``prompt`` and ``LLMClient``.
 * - ``resourceKind`` and ``resourceName``: the resource, or empty if it isn't known.
 * - ``model``: the LLM that answered, or empty if none did.
 * - ``username``: who sent it, or empty if nobody was signed in.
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
 * How long a set of requests took: the median, and the times within which 95% and 99% of them were answered.
 *
 * The latency report uses these fields for all of its requests, and for those of each period, resource, command and
 * LLM. Only the requests that succeeded and have a known time count, which are ``requests`` minus ``errors`` minus
 * ``untimed``. A refused request is answered at once, so including it would make a failing service look fast.
 *
 * **Fields**
 *
 * - ``requests``: every request, including those that failed.
 * - ``errors``: the requests with an HTTP status of 400 or more.
 * - ``untimed``: the requests that succeeded but whose time isn't known, such as those from before times were
 *   recorded.
 * - ``medianMs``, ``p95Ms`` and ``p99Ms``: in milliseconds, or null if there is no time to report. Each is the time
 *   of an actual request (the nearest-rank method), and not an average of two.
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
 * A resource that a user owns, such as an LLMClient or a Secret, with the usage of that resource since it was created.
 *
 * The user's and the student's detail reports list them. The usage counts every call that used the resource, whoever
 * made it. A shared LLMClient can therefore have a higher usage than its owner, and the resources' usage doesn't add
 * up to the user's.
 *
 * **Fields**
 *
 * - ``kind``: the kind of resource, e.g. ``LLMClient``, ``Secret`` or ``SmarterAuthToken``, which is a Smarter API
 *   key.
 * - ``resourceId``: the resource's id. It is null for a kind whose ids aren't numbers, such as an API key.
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
 * A kind of request that failed for a student, and how often, which shows an instructor where the student is stuck.
 *
 * The ``failures`` of a ``StudentProgressReport`` are these, the most frequent first. For example, 12 ``requests``
 * with the ``command`` ``apply``, the ``thing`` ``Plugin`` and the ``statusCode`` 400 mean that 12 attempts to apply
 * a Plugin manifest were refused. The text of the requests isn't included.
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
 * One of the six steps of a course, such as sending a first prompt, and whether a student has reached it.
 *
 * A ``StudentProgressReport`` always has all six, in the order in which students usually reach them.
 *
 * **Fields**
 *
 * - ``milestone``: ``joined`` the account, sent the ``first_request``, applied the ``first_manifest``, sent the
 *   ``first_prompt``, created the ``first_llmclient``, or made the ``first_deployment``.
 * - ``reached``: whether the student has reached it, at any time.
 * - ``reachedAt``: when they did. It can be null for a milestone that was reached, because the time isn't always
 *   recorded. An LLMClient that was deployed from the web console, for example, has none.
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
 * What one student did on one day or in one week of a progress report.
 *
 * The ``periods`` of a ``StudentProgressReport`` are these, one for every day or week of the range, including those
 * without requests. ``start`` is the period's first day. A week starts on Monday.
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
 * The query string of a student's progress, ``GET /api/web/account/reports/student-progress/<userProfileId>/``.
 *
 * ``granularity`` is the length of a period, ``day`` or ``week``. Without a ``start``, the report covers 30 days or
 * 12 weeks, and without an ``end``, it ends today, in UTC.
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
 * The progress of one student: what they did by day or week, the milestones that they reached, and what failed.
 *
 * It is the response of ``GET /api/web/account/reports/student-progress/<userProfileId>/``. An instructor opens it
 * from the class's report. A student may see their own. It never contains what the student or an LLM wrote.
 *
 * **Fields**
 *
 * - ``student``: the student's row of the class's report, for the range of this one.
 * - ``earliest``: the first day that a range can include. Older requests have been deleted.
 * - ``journalEnabled``: whether requests are being recorded. While they aren't, nothing new is counted.
 * - ``inactiveAfterDays``: the number of days without a request after which a student counts as inactive.
 * - ``milestones``: the six steps of a course, reached or not.
 * - ``periods``: each day or week of the range, the oldest first.
 * - ``failures``: the requests of the range that failed, by kind of resource, command and HTTP status, the most
 *   frequent first.
 * - ``resources``: what the student owns now, by kind and name.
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
 * The query string of a user's report, ``GET /api/web/account/reports/user/<userProfileId>/``: the range of days.
 *
 * Without a ``start``, the report covers the last 12 months, and without an ``end``, it ends today. Usage is
 * reported by month, so the report starts on the first day of the month in which ``start`` is.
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
 * One user of an account: who they are, their usage by month, and the resources that they own.
 *
 * It is the response of ``GET /api/web/account/reports/user/<userProfileId>/``, which the web console requests when
 * an administrator opens a user in the user list. A user may open their own.
 *
 * **Fields**
 *
 * - ``scope``: whose users the signed-in user may see: ``all``, ``account`` or ``own``.
 * - ``isActive``: whether the user can sign in.
 * - ``dateJoined``: when the user joined the account.
 * - ``lastLogin``: when the user last signed in, or null if they never did.
 * - ``start`` and ``end``: the range of the report. Its first month is always reported from its first day.
 * - ``lifetime``: the user's usage since they joined the account, whatever the range.
 * - ``totals``: the usage in the range, which is the sum of the ``months``.
 * - ``months``: the usage of each month of the range, the oldest first.
 * - ``resources``: what the user owns, by kind and name.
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
