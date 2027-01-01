/**
 * The web console session contract: generated from contract/console-session.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * What the web console needs to start, from GET /api/web/session/: the user, the account, the platform's branding, its sign-in options, features and languages, and the state of the welcome dialog and onboarding hints; and the requests and responses of its account api, /api/web/account/. Generated from smarter.apps.backoffice.console.session.contract and smarter.apps.core.account.api.web.contract; do not edit.
 */
export interface SmarterWebConsoleSessionContract {
  [k: string]: unknown;
}
/**
 * An account, and what the signed-in user may change of it: the response of ``/api/web/account/account-editor/``.
 *
 * Someone who administers a department, for example, may be allowed to change the accounts of its courses, but not
 * the department's own.
 *
 * The web console's Account page requests it with ``GET`` to show an account, and receives it again from the
 * ``POST`` that saves one, with the values as they were saved. A staff user can open an account and yet be allowed
 * to change little or nothing of it.
 *
 * **Fields**
 *
 * - ``account``: the account's values. Its ``parent`` is empty if the user doesn't administer that account, even if
 *   it isn't a top-level account: ``parentLabel`` then says so.
 * - ``lockedFields``: the camelCase names of the fields that the user may not change. The server refuses a request
 *   that changes one of them.
 * - ``parentLabel``: the text to show instead of a parent that the user couldn't choose. It is empty otherwise.
 * - ``shareScopeLabel``: the text that describes a ``shareScope`` of ``unchanged``. It is empty otherwise.
 * - ``note``: why the user may change little or nothing. It is empty if they may change the account.
 * - ``canAddUsers``: whether the user may add users to the account.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "AccountDetail".
 */
export interface AccountDetail {
  account: NewAccount;
  /**
   * Whether the user administers the account's users.
   */
  canAddUsers: boolean;
  /**
   * The fields that the user may not change, by their camelCase names.
   */
  lockedFields: string[];
  /**
   * Why the user may change little or nothing of the account, in the session's language, or empty.
   */
  note: string;
  /**
   * What to show for a parent that the user may not know of, whose number is empty, or empty.
   */
  parentLabel: string;
  /**
   * What to call the choice 'unchanged', in the session's language, or empty.
   */
  shareScopeLabel: string;
}
/**
 * The account's values. Its shareScope is 'unchanged' for a choice that the user couldn't make themselves.
 */
export interface NewAccount {
  /**
   * The account number, e.g. 1234-5678-9012, or empty for a random one.
   */
  accountNumber: string;
  /**
   * The address's first line, or empty.
   */
  address1: string;
  /**
   * The address's second line, or empty.
   */
  address2: string;
  /**
   * The city, or empty.
   */
  city: string;
  /**
   * The account's company name, e.g. a class's or a department's.
   */
  companyName: string;
  /**
   * The ISO 3166 country code, e.g. US, or empty.
   */
  country: string;
  /**
   * The ISO 4217 currency code, e.g. USD, or empty.
   */
  currency: string;
  /**
   * Whether the account is active. An inactive one's Providers answer no prompts.
   */
  isActive: boolean;
  /**
   * The BCP 47 language tag, e.g. en-US, or empty.
   */
  language: string;
  /**
   * The number of the account above it in its organization. Only a superuser may leave it empty, for a top-level account, directly under the Smarter account.
   */
  parent: string;
  /**
   * The phone number, or empty.
   */
  phoneNumber: string;
  /**
   * The postal code, or empty.
   */
  postalCode: string;
  /**
   * Whose whole subtree may read its resources: self, the number of one of its ancestors, or empty to share nothing.
   */
  shareScope: string;
  /**
   * The state or region, or empty.
   */
  state: string;
  /**
   * The IANA time zone, e.g. America/New_York, or empty.
   */
  timezone: string;
  /**
   * Whether it, and every account under it, may use what accounts outside its own subtree share. The Smarter account's resources are always shared.
   */
  useSharedResources: boolean;
}
/**
 * The response to a request that was refused: why, for the form as a whole and for each of its fields.
 *
 * Every endpoint of the account api returns it with an error status, such as ``400`` for a value that isn't
 * accepted, ``403`` for something that the user may not do, or ``429`` for too many attempts. The messages are in
 * the language of the session, and the web console shows them as they are.
 *
 * **Fields**
 *
 * - ``detail``: the reason, which is shown above the form. It is always present.
 * - ``fieldErrors``: the messages about single fields, which are shown beside them, e.g.
 *   ``{"password": ["This password is too common."]}``. The keys are the camelCase names of the fields in the
 *   request. It is empty when no field in particular is to blame.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "AccountErrors".
 */
export interface AccountErrors {
  /**
   * Why, for the whole form, in the session's language.
   */
  detail: string;
  /**
   * The messages of each field that was refused, by its camelCase name; empty when none was.
   */
  fieldErrors: {
    [k: string]: string[];
  };
}
/**
 * The response to a request that succeeded, when the only result to report is a message for the user.
 *
 * Signing up, requesting an activation or a password reset link, and checking and using a reset link return it.
 * ``detail`` is a sentence in the language of the session, which the web console shows as it is. For a requested
 * link, it doesn't say whether an email was sent.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "AccountMessage".
 */
export interface AccountMessage {
  /**
   * What happened, in the session's language.
   */
  detail: string;
}
/**
 * A request for a new activation link: the body of ``POST /api/web/account/activation-resend/``.
 *
 * It is for a user who signed up, and whose first link expired or got lost. ``email`` is the address with which they
 * signed up. The answer is the same ``AccountMessage`` whether or not an email was sent. None is sent if no inactive
 * user has the address, or if the user must wait for an administrator, as one who signed up with a social login
 * does.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ActivationResendRequest".
 */
export interface ActivationResendRequest {
  /**
   * The email address to send a new activation link to.
   */
  email: string;
}
/**
 * An account that the web console suggests as the user types: its number, its name and the accounts above it.
 *
 * An ``AdministeredAccounts`` response has them. The Users pages use one as the account whose users to show or to
 * add to, and the Add New Account page as the parent of a new account.
 *
 * ``ancestors`` tells accounts with similar names apart, and gives the choices for sharing: a new account under this
 * one may share its resources with any of them. They are ordered from the parent upwards. The list has only the
 * accounts that the signed-in user administers, and never the Smarter account, which is above every account.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "AdministeredAccount".
 */
export interface AdministeredAccount {
  /**
   * The account's number, e.g. 1234-5678-9012.
   */
  accountNumber: string;
  /**
   * The accounts above it that the user may know of, nearest first, without the Smarter account. An account under it may share with any of them.
   */
  ancestors: NewUserAccount[];
  /**
   * The account's company name.
   */
  name: string;
}
/**
 * An account, as the web console displays it: its number and its name.
 *
 * An account is a group of users who belong together: a company, a functional area such as Human Resources, a class
 * section, or any other organizational unit. ``name`` is the name of that group, e.g. ``Biology 101, Section 2``.
 *
 * The console's pages for accounts and users use it wherever they name an account, for example as a suggestion, or
 * as the account whose settings a page shows. ``accountNumber``, such as ``1234-5678-9012``, identifies the account
 * in later requests. An account that the signed-in user may not know of is never sent.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewUserAccount".
 */
export interface NewUserAccount {
  /**
   * The account's number, e.g. 1234-5678-9012.
   */
  accountNumber: string;
  /**
   * The account's company name.
   */
  name: string;
}
/**
 * The accounts that match what a user typed: the response of ``GET /api/web/account/administered-accounts/``.
 *
 * The web console's pages for accounts and users request it while the user types part of a company name, or the
 * start of an account number. It has at most 20 accounts, by name. If there are more, the user narrows the search by
 * typing more. It is empty if nothing matches among the accounts that the user administers.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "AdministeredAccounts".
 */
export interface AdministeredAccounts {
  /**
   * The accounts, by name, at most 20.
   */
  accounts: AdministeredAccount[];
}
/**
 * A user to add to an account, or to remove from one: the body of ``POST /api/web/account/user-accounts/``.
 *
 * The Users page sends it, and receives the ``UserDetail`` after the change. A user who is added is sent the
 * account's welcome email. Removing a user deletes what they own in the account, which can't be undone.
 *
 * **Fields**
 *
 * - ``id``: the user's id.
 * - ``accountNumber``: the account that they join or leave.
 * - ``action``: ``add`` or ``remove``.
 * - ``deleteOwned``: confirms that the resources that the user owns in the account may be deleted. If it is false
 *   and there are any, the removal is refused.
 * - ``shownAccountNumber``: the account whose settings the response should have, or empty. It is the one that the
 *   page shows, which can be another than the one that changes.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ChangeUserAccountRequest".
 */
export interface ChangeUserAccountRequest {
  /**
   * The number of the account to add them to, or remove them from.
   */
  accountNumber: string;
  /**
   * Whether to add or remove them.
   */
  action: "add" | "remove";
  /**
   * Whether to delete what the user owns in the account. Without it, removing one who owns something is refused.
   */
  deleteOwned: boolean;
  /**
   * The user's id.
   */
  id: number;
  /**
   * The number of the account whose settings the page shows, for the response, or empty.
   */
  shownAccountNumber: string;
}
/**
 * The account that the console acts for: that of the user's selected profile.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleAccount".
 */
export interface ConsoleAccount {
  /**
   * The account's number, e.g. 3141-5926-5359.
   */
  accountNumber: string;
  /**
   * The account's company name.
   */
  name: string;
}
/**
 * The counts that the sidebar shows beside its items.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleBadges".
 */
export interface ConsoleBadges {
  /**
   * Installed extensions with an update; 0 for a user who isn't a superuser.
   */
  extensionUpdates: number;
}
/**
 * The platform's identity and contacts, which the console shows in its header, footer and sign-in pages.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleBranding".
 */
export interface ConsoleBranding {
  /**
   * A page for contacting the organization.
   */
  contactUrl: string;
  /**
   * The copyright notice of the footer.
   */
  copyright: string;
  /**
   * Its postal address, on one line, or empty.
   */
  corporateAddress: string;
  /**
   * The organization that runs this platform.
   */
  corporateName: string;
  /**
   * This platform's own url, e.g. https://platform.example.com.
   */
  environmentUrl: string;
  /**
   * The legal page: terms, privacy and cookies.
   */
  legalUrl: string;
  /**
   * The logo, an absolute url on the project's CDN.
   */
  logoUrl: string;
  /**
   * The organization's website.
   */
  marketingSiteUrl: string;
  /**
   * The name of the platform's primary contact, or empty.
   */
  primaryContact: string;
  /**
   * A one-sentence description of the product.
   */
  productDescription: string;
  /**
   * The product's name, e.g. The Smarter Project.
   */
  productName: string;
  /**
   * The documentation, docs.smarter.sh.
   */
  projectDocsUrl: string;
  /**
   * The Smarter project's website.
   */
  projectWebsiteUrl: string;
  /**
   * The support email address, or empty.
   */
  supportEmail: string;
  /**
   * When support answers, or empty.
   */
  supportHours: string;
  /**
   * The support phone number, or empty.
   */
  supportPhoneNumber: string;
  /**
   * The organization's Facebook page, or empty.
   */
  urlFacebook: string;
  /**
   * The organization's LinkedIn page, or empty.
   */
  urlLinkedin: string;
  /**
   * An invitation to the project's Slack workspace, or empty.
   */
  urlSlack: string;
  /**
   * The organization's X/Twitter page, or empty.
   */
  urlTwitter: string;
}
/**
 * The names and domain of Django's cookies, which the console's api calls send.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleCookies".
 */
export interface ConsoleCookies {
  /**
   * The cookies' domain, or empty for the request's host.
   */
  cookieDomain: string;
  /**
   * The CSRF cookie, whose value is sent as X-CSRFToken.
   */
  csrfCookieName: string;
  /**
   * The session cookie.
   */
  sessionCookieName: string;
}
/**
 * The console's optional features: which pages exist, and which tabs and widgets show.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleFlags".
 */
export interface ConsoleFlags {
  /**
   * Whether the Catalogs pages exist.
   */
  catalog: boolean;
  /**
   * Whether the Connections pages exist.
   */
  connection: boolean;
  /**
   * Whether the Custom Domains pages exist.
   */
  customdomain: boolean;
  /**
   * Whether the header shows a Did you know? tip.
   */
  didYouKnow: boolean;
  /**
   * Whether the Guardrails pages exist.
   */
  guardrail: boolean;
  /**
   * Whether the Interviews pages exist.
   */
  interview: boolean;
  /**
   * Whether the LLMClients pages exist.
   */
  llmclient: boolean;
  /**
   * Whether the LLMHosts pages exist.
   */
  llmhost: boolean;
  /**
   * Whether the LLMTools and Extensions pages exist.
   */
  llmtool: boolean;
  /**
   * Whether the manifest drop zone page exists.
   */
  manifestDropZone: boolean;
  /**
   * Whether the MCPClients pages exist.
   */
  mcpclient: boolean;
  /**
   * Whether the Orchestrators pages exist.
   */
  orchestrator: boolean;
  /**
   * Whether the Prompt Passthrough page exists: it is the Proxy app's, so it follows its flag.
   */
  passthrough: boolean;
  /**
   * Whether the Providers pages exist.
   */
  provider: boolean;
  /**
   * Whether the Proxies pages exist.
   */
  proxy: boolean;
  /**
   * Whether the React apps log their debugging output.
   */
  reactDebugMode: boolean;
  /**
   * Whether the Secrets pages exist.
   */
  secret: boolean;
  /**
   * Whether the Server Logs tabs show.
   */
  serverLogs: boolean;
  /**
   * Whether the Databases and FileStores pages exist.
   */
  storage: boolean;
  /**
   * Whether the Terminal page exists for this user, a superuser.
   */
  terminal: boolean;
  /**
   * Whether the VectorSearches pages exist.
   */
  vectorsearch: boolean;
  /**
   * Whether the Vectorstores pages exist.
   */
  vectorstore: boolean;
}
/**
 * The console's languages, and the one that this response, and the session, are in.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleLanguage".
 */
export interface ConsoleLanguage {
  /**
   * Whether the session's language is written right to left.
   */
  bidi: boolean;
  /**
   * The code of the session's language.
   */
  current: string;
  /**
   * Every language the menu offers.
   */
  languages: ConsoleLanguageOption[];
}
/**
 * A language that the console is translated into.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleLanguageOption".
 */
export interface ConsoleLanguageOption {
  /**
   * Its code, e.g. pt-br.
   */
  code: string;
  /**
   * Its name, in itself, e.g. Português Brasileiro.
   */
  name: string;
}
/**
 * The state of the console's onboarding hints for the user.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleOnboarding".
 */
export interface ConsoleOnboarding {
  /**
   * Whether hints show by themselves.
   */
  enabled: boolean;
  /**
   * The hints that the user has seen, which no longer show by themselves.
   */
  seen: string[];
}
/**
 * Everything that the console needs to start, for the request's user, or for a visitor who isn't signed in.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleSession".
 */
export interface ConsoleSession {
  /**
   * The account the console acts for, or null.
   */
  account: ConsoleAccount | null;
  /**
   * The sidebar's counts, or null.
   */
  badges: ConsoleBadges | null;
  branding: ConsoleBranding;
  cookies: ConsoleCookies;
  flags: ConsoleFlags;
  /**
   * Whether the request has a signed-in user.
   */
  isAuthenticated: boolean;
  language: ConsoleLanguage;
  /**
   * The onboarding hints' state, or null.
   */
  onboarding: ConsoleOnboarding | null;
  /**
   * Every SAM kind, sorted by name, e.g. LLMClient: the docs pages list each one's example manifest and JSON Schema.
   */
  samKinds: string[];
  /**
   * The sidebar's links, or null.
   */
  sidebar: ConsoleSidebar | null;
  signIn: ConsoleSignIn;
  /**
   * The signed-in user, or null.
   */
  user: ConsoleUser | null;
  /**
   * The platform's version.
   */
  version: string;
  /**
   * The welcome dialog's state, or null.
   */
  welcome: ConsoleWelcome | null;
}
/**
 * The urls of the sidebar's links, reversed by the backend.
 *
 * A link that the platform or the user doesn't have is null, and the sidebar leaves it out.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleSidebar".
 */
export interface ConsoleSidebar {
  /**
   * The Account page, for a staff user or a superuser.
   */
  account: string | null;
  /**
   * The Django admin, for a staff user.
   */
  admin: string | null;
  /**
   * The API Keys list.
   */
  apiKeys: string;
  /**
   * Smarter App Builder, while the platform has it enabled.
   */
  appBuilder: string | null;
  /**
   * The Approvals page, where an approver allows or denies a tool call, while LLMTools are enabled.
   */
  approvals: string | null;
  /**
   * The Budgets list.
   */
  budgets: string;
  /**
   * The Catalogs list, while Catalogs are enabled.
   */
  catalogs: string | null;
  /**
   * The CLI Activity page: the cli's usage reports and history.
   */
  cliActivity: string;
  /**
   * The Connections list, while connections are enabled.
   */
  connections: string | null;
  /**
   * The Custom Domains list, while Custom Domains are enabled.
   */
  customDomains: string | null;
  /**
   * The dashboard.
   */
  dashboard: string;
  /**
   * The Databases list, while storage is enabled.
   */
  databases: string | null;
  /**
   * The example manifests.
   */
  exampleManifests: string;
  /**
   * The Extensions console, while LLMTools are enabled.
   */
  extensions: string | null;
  /**
   * The FileStores list, while storage is enabled.
   */
  fileStores: string | null;
  /**
   * The Guardrails list, while guardrails are enabled.
   */
  guardrails: string | null;
  /**
   * The Infrastructure Resources list, for a superuser.
   */
  infrastructureResources: string | null;
  /**
   * The Interviews list, while Interviews are enabled.
   */
  interviews: string | null;
  /**
   * The SAM JSON Schemas.
   */
  jsonSchemas: string;
  /**
   * The LLM Hosts list, while LLMHosts are enabled.
   */
  llmhost: string | null;
  /**
   * The LLM Host Compute list, while LLMHosts are enabled.
   */
  llmhostcompute: string | null;
  /**
   * The manifest drop zone, while it is enabled.
   */
  manifestDropZone: string | null;
  /**
   * The MCP Clients list, while MCPClients are enabled.
   */
  mcpclients: string | null;
  /**
   * The OpenAPI contract.
   */
  openapi: string;
  /**
   * The Orchestrators list, while orchestrators are enabled.
   */
  orchestrators: string | null;
  /**
   * The LLM Tools list, while LLMTools are enabled.
   */
  plugins: string | null;
  /**
   * The Prompt Passthrough, while it is enabled.
   */
  promptPassthrough: string | null;
  /**
   * The Providers list, while providers are enabled.
   */
  providers: string | null;
  /**
   * The Proxies list, while proxies are enabled.
   */
  proxies: string | null;
  /**
   * The Reports page: the usage reports of every kind of resource, and the cli's, in one place.
   */
  reports: string;
  /**
   * The Secrets list, while secrets are enabled.
   */
  secrets: string | null;
  /**
   * The Terminal, for a superuser, while it is enabled.
   */
  terminal: string | null;
  /**
   * The Users page, for a staff user or a superuser.
   */
  users: string | null;
  /**
   * The Vectorsearches list, while vectorsearches are enabled.
   */
  vectorsearches: string | null;
  /**
   * The Vectorstores list, while vectorstores are enabled.
   */
  vectorstores: string | null;
  /**
   * The LLMClients list, the Prompt Engineer's Workbench.
   */
  workbench: string;
}
/**
 * The ways to sign in or sign up that the sign-in pages offer.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleSignIn".
 */
export interface ConsoleSignIn {
  /**
   * Whether the sign-in pages show the doodle of the day.
   */
  doodle: boolean;
  /**
   * Whether the sign-in page shows its footer's links.
   */
  footerLinks: boolean;
  /**
   * Whether the Sign in with GitHub button shows.
   */
  github: boolean;
  /**
   * Whether the Sign in with Google button shows.
   */
  google: boolean;
  /**
   * Whether anyone may create an account: the sign-up page answers 404 if not.
   */
  signUp: boolean;
}
/**
 * The signed-in user.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleUser".
 */
export interface ConsoleUser {
  /**
   * Whether the user administers the account that the console acts for: a superuser, staff, or an admin of that account only, e.g. a department's head.
   */
  administersAccount: boolean;
  email: string;
  firstName: string;
  isStaff: boolean;
  isSuperuser: boolean;
  lastName: string;
  /**
   * The user's avatar, or the default image.
   */
  profileImageUrl: string;
  /**
   * How many accounts the user belongs to.
   */
  userProfileCount: number;
  username: string;
}
/**
 * The state of the welcome dialog for the user.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ConsoleWelcome".
 */
export interface ConsoleWelcome {
  /**
   * Whether it opens by itself now: the user hasn't closed it before, or its Show at startup box is ticked, and it hasn't been closed in this session.
   */
  show: boolean;
  /**
   * Whether the dialog's Show at startup box is ticked: it opens by itself at each sign-in.
   */
  showAtStartup: boolean;
}
/**
 * The values of a user that the Users page can show and change.
 *
 * The page receives them in a ``UserDetail``, and sends them all back in a ``SaveUserRequest``. Only those that
 * differ are saved. Most belong to the user as a whole. ``language``, ``isAccountAdmin`` and ``isTest`` are
 * different in each of the user's accounts: the request or response says which account they are for.
 *
 * **Fields**
 *
 * - ``username``: the name with which the user is identified. It can't be changed.
 * - ``password``: a new password, or empty to keep the current one. It is always empty in a response.
 * - ``role``: ``user`` for an ordinary user, ``staff`` for one who manages the users and resources of the accounts
 *   to which they belong, or ``superuser`` for one who manages everything.
 * - ``isActive``: whether the user can sign in.
 * - ``language``: the language in which the account's emails to them are written, as a code such as ``en``.
 * - ``isAccountAdmin``: whether the user manages all of the account's resources.
 * - ``isTest``: whether the user exists only for tests. They get no emails, and the platform's unit tests delete
 *   them.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "ExistingUser".
 */
export interface ExistingUser {
  /**
   * The email address.
   */
  email: string;
  /**
   * The first name.
   */
  firstName: string;
  /**
   * Whether the user administers the account, and only this one.
   */
  isAccountAdmin: boolean;
  /**
   * Whether the user can sign in.
   */
  isActive: boolean;
  /**
   * Whether the user is for tests: they get no emails, and the platform's unit tests delete them.
   */
  isTest: boolean;
  /**
   * The language of the emails that the account sends them, e.g. en.
   */
  language: string;
  /**
   * The last name.
   */
  lastName: string;
  /**
   * A new password, or empty to keep the user's own. Always empty in a response.
   */
  password: string;
  /**
   * What the user may do.
   */
  role: "user" | "staff" | "superuser";
  /**
   * The username, which never changes.
   */
  username: string;
}
/**
 * What was typed in the search field of the Users page: the body of ``POST /api/web/account/find-users/``.
 *
 * ``text`` is one or more words, e.g. ``ada love``. A user matches if every word is part of their name, username or
 * email address, in upper or lower case. The response is a ``FoundUsers``.
 *
 * It is a ``POST`` although it changes nothing, so that names and email addresses stay out of URLs, which servers
 * log.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "FindUsersRequest".
 */
export interface FindUsersRequest {
  /**
   * Part of a name, a username or an email address, or several, e.g. ada love.
   */
  text: string;
}
/**
 * A user that the Users page suggests while the signed-in user types.
 *
 * A ``FoundUsers`` response has them. ``id`` identifies the user in the requests that follow, such as
 * ``GET /api/web/account/user-editor/?user=<id>``. The other fields let the signed-in user recognize them. ``email``
 * and ``name`` are empty for a user who has none.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "FoundUser".
 */
export interface FoundUser {
  /**
   * The email address, or empty.
   */
  email: string;
  /**
   * The user's id.
   */
  id: number;
  /**
   * The first and last name, or empty.
   */
  name: string;
  /**
   * The username.
   */
  username: string;
}
/**
 * The users who match a search: the response of ``POST /api/web/account/find-users/``.
 *
 * It has at most 20 ``users``, by first and last name. If there are more, the signed-in user narrows the search by
 * typing more. A superuser finds everyone, and a staff user the users of the accounts to which they belong, and
 * themselves.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "FoundUsers".
 */
export interface FoundUsers {
  /**
   * The users, by name, at most 20.
   */
  users: FoundUser[];
}
/**
 * What removing a user from an account would do: the response of ``GET /api/web/account/user-accounts/``.
 *
 * The Users page requests it before it asks for confirmation. The request changes nothing.
 *
 * **Fields**
 *
 * - ``refusal``: why the user can't be removed, in the language of the session. For example, someone else's
 *   resources may use one of theirs. It is empty if they can be removed.
 * - ``owned``: the resources that the user owns in the account, by kind. They would be deleted, so if there are any,
 *   the ``ChangeUserAccountRequest`` that removes the user must have ``deleteOwned``.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "LeavingAccount".
 */
export interface LeavingAccount {
  /**
   * What the user owns in the account, which is deleted with their place in it.
   */
  owned: OwnedResourceCount[];
  /**
   * Why the user can't be removed from the account, in the session's language, or empty.
   */
  refusal: string;
}
/**
 * How many resources of one kind a user owns in an account, which are deleted if they are removed from it.
 *
 * Resources are what users create on Smarter, such as LLMClients, Plugins and Secrets. They belong to the user's
 * membership of one account, so they can't outlast it.
 *
 * The ``owned`` list of a ``LeavingAccount`` has one for each kind of which the user owns any. ``name`` is the
 * kind's plural name, e.g. ``Secrets``, for the web console to show.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "OwnedResourceCount".
 */
export interface OwnedResourceCount {
  /**
   * How many.
   */
  count: number;
  /**
   * The kind's plural name, e.g. Secrets.
   */
  name: string;
}
/**
 * The settings of an account, which is a group of users who belong together, whatever that group is in practice.
 *
 * An account can stand for a company, a functional area such as Finance, a class section with its students and
 * instructor, or any other organizational unit, such as a research lab. Users join it, and what they create there
 * stays separate from their other accounts. Accounts form a tree: a university can have an account above those of
 * its departments, which can have accounts for their courses. The tree, and the settings here, decide which accounts
 * can use each other's resources.
 *
 * The web console sends it in a ``NewAccountsRequest`` to create an account, and by itself to
 * ``POST /api/web/account/account-editor/`` to change one. It receives it in an ``AccountDetail``. Every field must
 * be present, and a text that isn't known is empty.
 *
 * **Fields**
 *
 * - ``companyName``: the name of whatever the account stands for, e.g. ``Acme Corp`` or ``Biology 101, Section 2``.
 *   No two accounts can have the same one.
 * - ``accountNumber``: for a new account, the number that it gets, or empty for a random one. For an existing
 *   account, it says which one to change, because a number never changes.
 * - ``parent``: the number of the account above it. It is empty for a top-level account, which only a superuser may
 *   create, because its owner is billed for its usage.
 * - ``shareScope``: who may use the account's resources besides its own users. It is empty for nobody; ``self`` for
 *   the accounts under it; or the number of an account above it, for all of the accounts under that one. In an
 *   ``AccountDetail``, it can also be ``unchanged``, for a choice that the user couldn't make themselves.
 * - ``useSharedResources``: whether the account, and those under it, may use what other accounts share with them. If
 *   it is false, they can use only resources from this account downwards, and those of the Smarter account.
 * - ``isActive``: whether the account is active. The Providers of an inactive account answer no prompts.
 * - ``country``, ``language``, ``timezone`` and ``currency``: standard codes, e.g. ``US``, ``en-US``,
 *   ``America/New_York`` and ``USD``.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewAccount".
 */
export interface NewAccount1 {
  /**
   * The account number, e.g. 1234-5678-9012, or empty for a random one.
   */
  accountNumber: string;
  /**
   * The address's first line, or empty.
   */
  address1: string;
  /**
   * The address's second line, or empty.
   */
  address2: string;
  /**
   * The city, or empty.
   */
  city: string;
  /**
   * The account's company name, e.g. a class's or a department's.
   */
  companyName: string;
  /**
   * The ISO 3166 country code, e.g. US, or empty.
   */
  country: string;
  /**
   * The ISO 4217 currency code, e.g. USD, or empty.
   */
  currency: string;
  /**
   * Whether the account is active. An inactive one's Providers answer no prompts.
   */
  isActive: boolean;
  /**
   * The BCP 47 language tag, e.g. en-US, or empty.
   */
  language: string;
  /**
   * The number of the account above it in its organization. Only a superuser may leave it empty, for a top-level account, directly under the Smarter account.
   */
  parent: string;
  /**
   * The phone number, or empty.
   */
  phoneNumber: string;
  /**
   * The postal code, or empty.
   */
  postalCode: string;
  /**
   * Whose whole subtree may read its resources: self, the number of one of its ancestors, or empty to share nothing.
   */
  shareScope: string;
  /**
   * The state or region, or empty.
   */
  state: string;
  /**
   * The IANA time zone, e.g. America/New_York, or empty.
   */
  timezone: string;
  /**
   * Whether it, and every account under it, may use what accounts outside its own subtree share. The Smarter account's resources are always shared.
   */
  useSharedResources: boolean;
}
/**
 * The regional settings with which a new account starts on the Add New Account page, until the user chooses others.
 *
 * They are the ``defaults`` of a ``NewAccountsOptions``. The time zone is that of the platform's servers, and the
 * language is the web console's default. The page replaces ``country`` and ``currency`` with those of the user's
 * browser. The values are standard codes, e.g. ``US``, ``en-us``, ``America/Chicago`` and ``USD``.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewAccountDefaults".
 */
export interface NewAccountDefaults {
  /**
   * The ISO 3166 country code.
   */
  country: string;
  /**
   * The ISO 4217 currency code.
   */
  currency: string;
  /**
   * The BCP 47 language tag.
   */
  language: string;
  /**
   * The IANA time zone.
   */
  timezone: string;
}
/**
 * What happened, or would happen, to one account of a request to create accounts.
 *
 * A ``NewAccountsResponse`` has one for each ``NewAccount`` of the request, in the same order.
 *
 * **Fields**
 *
 * - ``status``: ``new`` if a check (``dryRun``) found that the account can be created, ``created`` if it was, or
 *   ``refused``.
 * - ``message``: why the account was refused, in the language of the session. It is empty for any other status.
 * - ``accountNumber``: the account's number. A random number is chosen only when the account is created, so until
 *   then it is empty for an account without one.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewAccountResult".
 */
export interface NewAccountResult {
  /**
   * The account's number, or empty until a random one is chosen.
   */
  accountNumber: string;
  /**
   * Why the account was refused, in the session's language, or empty.
   */
  message: string;
  /**
   * Of a check: new, for an account that can be created. Of a creation: created. Or refused.
   */
  status: "new" | "created" | "refused";
}
/**
 * The choices on the Add New Account page: the response of ``GET /api/web/account/new-accounts/``.
 *
 * The page requests it when it opens. It doesn't list the accounts under which a new one can be created, because
 * there may be thousands: the page searches for them with ``GET /api/web/account/administered-accounts/``.
 *
 * **Fields**
 *
 * - ``everyone``: the Smarter account, which stands for every account on the platform when it is chosen as a
 *   ``shareScope``. It is null for a user who isn't a superuser, because only a superuser may share an account's
 *   resources with everyone.
 * - ``defaults``: the regional settings with which a new account starts.
 * - ``countries``, ``timezones`` and ``currencies``: the codes that an account may have for its settings.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewAccountsOptions".
 */
export interface NewAccountsOptions {
  /**
   * The ISO 3166 two-letter country codes.
   */
  countries: string[];
  /**
   * The ISO 4217 currency codes.
   */
  currencies: string[];
  defaults: NewAccountDefaults1;
  /**
   * The Smarter account, for a superuser, who may share an account with the whole platform, or null.
   */
  everyone: NewUserAccount | null;
  /**
   * The IANA time zones.
   */
  timezones: string[];
}
/**
 * The regional settings to start with.
 */
export interface NewAccountDefaults1 {
  /**
   * The ISO 3166 country code.
   */
  country: string;
  /**
   * The ISO 4217 currency code.
   */
  currency: string;
  /**
   * The BCP 47 language tag.
   */
  language: string;
  /**
   * The IANA time zone.
   */
  timezone: string;
}
/**
 * The accounts to create: the body of ``POST /api/web/account/new-accounts/``.
 *
 * The web console's Add New Account page sends it twice: first with ``dryRun``, to show which accounts would be
 * refused, and then without it, to create them. The response is a ``NewAccountsResponse``. ``accounts`` has from 1
 * to 50 accounts, each of which is created by itself, so one that is refused doesn't prevent the others from being
 * created. A staff user becomes the administrator of the accounts that they create.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewAccountsRequest".
 */
export interface NewAccountsRequest {
  /**
   * The accounts to create.
   *
   * @minItems 1
   * @maxItems 50
   */
  accounts: [NewAccount1, ...NewAccount1[]];
  /**
   * Whether to only check the accounts, and save nothing.
   */
  dryRun: boolean;
}
/**
 * The outcome of a request to create accounts: the response of ``POST /api/web/account/new-accounts/``.
 *
 * ``results`` has one ``NewAccountResult`` for each account of the ``NewAccountsRequest``, in the same order. The
 * HTTP status is ``200`` even if every account was refused, so a client must read each result to know which accounts
 * were created.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewAccountsResponse".
 */
export interface NewAccountsResponse {
  /**
   * Each account's result, in the request's order.
   */
  results: NewAccountResult[];
}
/**
 * A new password for the user of a reset link: the body of ``POST /api/web/account/password-reset/<uidb64>/<token>/``.
 *
 * The page that a password reset link opens sends it. The link's two parts, in the URL, say whose password it is.
 * The request is refused if ``password`` and ``passwordConfirm`` differ, or if the password is too weak. Afterwards,
 * the link no longer works, and the user signs in with the new password.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewPasswordRequest".
 */
export interface NewPasswordRequest {
  /**
   * The new password, which Django's password validators must accept.
   */
  password: string;
  /**
   * The new password again.
   */
  passwordConfirm: string;
}
/**
 * A person to add to an account, such as a student who joins a class: one row of the Add New User page.
 *
 * A user is a person who signs in to Smarter, and an account is a group, such as a company or a class section. One
 * user can belong to several accounts, so adding someone to an account doesn't always create a user.
 *
 * The web console's page sends them as the ``users`` of a ``NewUsersRequest``, and receives a ``NewUserResult`` for
 * each. Someone who has a user already is recognized by their ``username`` and ``email`` together. They join the
 * account and keep their name, password and role. If only one of the two belongs to an existing user, the row is
 * refused.
 *
 * **Fields**
 *
 * - ``password``: the user's first password. If it is empty, Smarter sets a random one, and the user can choose
 *   their own with Forgot Password. It is ignored for an existing user.
 * - ``role``: what the user may do on the platform. ``user`` is an ordinary user, ``staff`` manages the users and
 *   resources of the accounts to which they belong, and ``superuser`` manages everything. Only a superuser may add a
 *   superuser. A row that asks for a higher role than an existing user has is refused.
 * - ``isAccountAdmin``: whether the user manages all of this account's resources. It gives them nothing in their
 *   other accounts, and applies to an existing user too.
 * - ``isTest``: whether the user exists only for tests. They get no emails, and the platform's unit tests delete
 *   them. It applies to an existing user too.
 * - ``sendPasswordEmail``: whether to email a new user their password.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewUser".
 */
export interface NewUser {
  /**
   * The email address.
   */
  email: string;
  /**
   * The first name.
   */
  firstName: string;
  /**
   * Whether the user administers this account, and only this one. Staff and superusers always do.
   */
  isAccountAdmin: boolean;
  /**
   * Whether the user is for tests: they get no emails, and the platform's unit tests delete them.
   */
  isTest: boolean;
  /**
   * The last name.
   */
  lastName: string;
  /**
   * The password, or empty: the user then chooses one with Forgot Password.
   */
  password: string;
  /**
   * What the user may do. Only a superuser may add a superuser.
   */
  role: "user" | "staff" | "superuser";
  /**
   * Whether to email the user their password, entered or random, if they are new.
   */
  sendPasswordEmail: boolean;
  /**
   * The username.
   */
  username: string;
}
/**
 * What happened, or would happen, to one row of a request to add users to an account.
 *
 * A ``NewUsersResponse`` has one for each ``NewUser`` of the request, in the same order.
 *
 * **Fields**
 *
 * - ``status``: the answer to a check (``dryRun``) is ``new`` for someone who has no user yet, or ``existing`` for a
 *   user who would join the account. The answer to an addition is ``created`` or ``added``, for the same two cases.
 *   Either can also be ``member``, for a user who is in the account already and for whom nothing changes, or
 *   ``refused``.
 * - ``message``: why the row was refused, in the language of the session. It is empty for any other status.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewUserResult".
 */
export interface NewUserResult {
  /**
   * Why the user was refused, in the session's language, or empty.
   */
  message: string;
  /**
   * Of a check: new, for a user who will be created, or existing, for one who exists and will join the account. Of an addition: created or added. Of either: member, for one who is in the account already, or refused.
   */
  status: "new" | "existing" | "member" | "created" | "added" | "refused";
}
/**
 * What the signed-in user may do on the Add New User page: the response of ``GET /api/web/account/new-users/``.
 *
 * The page requests it when it opens, and shows only the choices that the user has.
 *
 * **Fields**
 *
 * - ``account``: the account with which the page starts: the one that a link named, or else the first to which the
 *   user may add users. It is null if there is none.
 * - ``canChooseAccount``: whether the user may add users to more than one account.
 * - ``canAddSuperusers``: whether the user may add superusers. Only a superuser may.
 * - ``sendsPasswordEmail``: the initial value of a new user's ``sendPasswordEmail``, which an operator sets for the
 *   platform.
 * - ``maxUsers``: the largest number of users in one ``NewUsersRequest``. The page splits a longer list into several
 *   requests.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewUsersOptions".
 */
export interface NewUsersOptions {
  /**
   * The account that the page starts with, or null if they may add users to none.
   */
  account: NewUserAccount | null;
  /**
   * Whether they may add superusers, as well as staff.
   */
  canAddSuperusers: boolean;
  /**
   * Whether there is another account that they may add users to, so that they have a choice.
   */
  canChooseAccount: boolean;
  /**
   * The most users that one request may have.
   */
  maxUsers: number;
  /**
   * Whether new users are emailed their passwords, unless the user chooses otherwise.
   */
  sendsPasswordEmail: boolean;
}
/**
 * The people to add to an account: the body of ``POST /api/web/account/new-users/``.
 *
 * The web console's Add New User page sends it twice: first with ``dryRun``, to show what would happen to each row,
 * and then without it, to add them. The response is a ``NewUsersResponse``. A row that is refused doesn't prevent
 * the others from being added.
 *
 * **Fields**
 *
 * - ``accountNumber``: the account that they join. The signed-in user must be allowed to add users to it, or the
 *   response is ``404``.
 * - ``language``: the language in which new users get their emails, as a code such as ``en``.
 * - ``dryRun``: whether to only check the rows. Nothing is saved, and no email is sent.
 * - ``users``: from 1 to 50 users.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewUsersRequest".
 */
export interface NewUsersRequest {
  /**
   * The number of the account that the users join.
   */
  accountNumber: string;
  /**
   * Whether to only check the users, and save nothing.
   */
  dryRun: boolean;
  /**
   * The language of the new users' emails, e.g. en.
   */
  language: string;
  /**
   * The users to add.
   *
   * @minItems 1
   * @maxItems 50
   */
  users: [NewUser, ...NewUser[]];
}
/**
 * The outcome of a request to add users to an account: the response of ``POST /api/web/account/new-users/``.
 *
 * ``results`` has one ``NewUserResult`` for each user of the ``NewUsersRequest``, in the same order. The HTTP status
 * is ``200`` even if every row was refused, so a client must read each result to know who was added.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "NewUsersResponse".
 */
export interface NewUsersResponse {
  /**
   * Each user's result, in the request's order.
   */
  results: NewUserResult[];
}
/**
 * A request for a password reset link: the body of ``POST /api/web/account/password-reset-request/``.
 *
 * The Forgot Password page sends it, with the ``email`` address of the user who can't sign in. The answer is the
 * same ``AccountMessage`` whether or not a user has the address, so it doesn't mean that an email was sent. The link
 * in the email leads to a page that sends a ``NewPasswordRequest``.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "PasswordResetRequest".
 */
export interface PasswordResetRequest {
  /**
   * The email address to send the link to.
   */
  email: string;
}
/**
 * One of a user's accounts, in the permissions diagram, and whether the user manages all of its resources.
 *
 * A ``UserPermissionMap`` has one for each account to which the user belongs and that the signed-in user
 * administers.
 *
 * **Fields**
 *
 * - ``accountNumber`` and ``name``: the account's number and company name.
 * - ``isShown``: whether it is the account whose settings are in the form. The values that the user hasn't saved yet
 *   apply to this one only.
 * - ``isActive``: whether the account is active.
 * - ``administers``: what lets the user manage every resource in the account: ``superuser``, ``staff`` or
 *   ``account_admin``. It is ``no`` if they manage only their own resources.
 * - ``isTest``: whether the user is a test user in this account.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "PermissionAccount".
 */
export interface PermissionAccount {
  /**
   * The account number, e.g. 1234-5678-9012.
   */
  accountNumber: string;
  /**
   * Whether the user manages every resource in it, and why: their role, or Account admin.
   */
  administers: "superuser" | "staff" | "account_admin" | "no";
  /**
   * Whether the account is active.
   */
  isActive: boolean;
  /**
   * Whether it is the account whose settings the form has.
   */
  isShown: boolean;
  /**
   * Whether the user is a test user in it.
   */
  isTest: boolean;
  /**
   * The company name.
   */
  name: string;
}
/**
 * The accounts to which one of a user's permissions applies, in the permissions diagram of the Users page.
 *
 * It is the ``scope`` of a ``UserPermission``. The accounts are named for the signed-in user who looks at the
 * diagram, so any that they may not open are left out.
 *
 * **Fields**
 *
 * - ``isEverywhere``: whether the permission applies to every account on the platform, as a superuser's do. The
 *   other fields then name none.
 * - ``accounts``: at most 5 accounts, the Smarter account first and then by name. It is empty for a permission that
 *   is denied, or that has nothing to do with accounts, such as opening the Django admin site.
 * - ``more``: how many others there are that the signed-in user may know of.
 * - ``hasHidden``: whether there are also accounts that the signed-in user may not know of. Their number isn't
 *   given.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "PermissionScope".
 */
export interface PermissionScope {
  /**
   * The first of the accounts that the signed-in user may know of, at most 5.
   */
  accounts: NewUserAccount[];
  /**
   * Whether there are others, that the signed-in user may not know of.
   */
  hasHidden: boolean;
  /**
   * Whether it is every account on the platform: a superuser's.
   */
  isEverywhere: boolean;
  /**
   * How many more there are that the signed-in user may know of.
   */
  more: number;
}
/**
 * A state, province or other region of a country, which the Add New Account page suggests for an address.
 *
 * ``name``, such as ``British Columbia``, is what the page enters in the account's ``state``. ``code`` is the
 * region's code in the ISO 3166-2 standard without the country's prefix, e.g. ``BC``. A ``Regions`` response
 * contains the regions of one country.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "Region".
 */
export interface Region {
  /**
   * The region's code in its country, e.g. BC.
   */
  code: string;
  /**
   * The region's name, e.g. British Columbia.
   */
  name: string;
}
/**
 * The regions of a country: the response of ``GET /api/web/account/regions/``.
 *
 * The Add New Account page requests it when the user chooses a country, and suggests the ``regions`` for the State
 * or region field. The list is empty for a country that has no regions, and for an unknown country code. The regions
 * are only suggestions: an account accepts any text as its ``state``.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "Regions".
 */
export interface Regions {
  /**
   * The regions, by name. Some countries have none.
   */
  regions: Region[];
}
/**
 * The changes to a user: the body of ``POST /api/web/account/user-editor/``.
 *
 * The Users page sends every value of the form, and Smarter saves those that differ from the current ones. The
 * response is the ``UserDetail`` after the change. If one value is refused, nothing is saved.
 *
 * **Fields**
 *
 * - ``id``: the user's id, from a ``UserDetail`` or a ``FoundUser``.
 * - ``accountNumber``: the account for which the user's ``language``, ``isAccountAdmin`` and ``isTest`` are saved.
 *   If it is empty, those three can't change.
 * - ``user``: the user's values.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SaveUserRequest".
 */
export interface SaveUserRequest {
  /**
   * The number of the account that the last three values are about, or empty for none.
   */
  accountNumber: string;
  /**
   * The user's id.
   */
  id: number;
  user: ExistingUser1;
}
/**
 * The user's values. Those that didn't change are left alone.
 */
export interface ExistingUser1 {
  /**
   * The email address.
   */
  email: string;
  /**
   * The first name.
   */
  firstName: string;
  /**
   * Whether the user administers the account, and only this one.
   */
  isAccountAdmin: boolean;
  /**
   * Whether the user can sign in.
   */
  isActive: boolean;
  /**
   * Whether the user is for tests: they get no emails, and the platform's unit tests delete them.
   */
  isTest: boolean;
  /**
   * The language of the emails that the account sends them, e.g. en.
   */
  language: string;
  /**
   * The last name.
   */
  lastName: string;
  /**
   * A new password, or empty to keep the user's own. Always empty in a response.
   */
  password: string;
  /**
   * What the user may do.
   */
  role: "user" | "staff" | "superuser";
  /**
   * The username, which never changes.
   */
  username: string;
}
/**
 * A resource that another account shares, and what uses it in the account that may stop using shared resources.
 *
 * A ``SharedResourcesInUse`` response has one for each such resource, or two if some of its uses stop and others
 * don't. The names are only those that the signed-in user may know. The others are left empty or counted.
 *
 * **Fields**
 *
 * - ``kind`` and ``name``: the shared resource, e.g. a Guardrail. ``name`` is empty if the user may not read the
 *   resource.
 * - ``usedBy``: the kind and name of each resource that uses it, e.g. ``LLMClient hr_helper``.
 * - ``otherUses``: how many more resources use it, whose names the user may not know.
 * - ``stops``: whether the resources that use it stop working when it is no longer shared. If it is false, they were
 *   linked to it earlier, and keep using it.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SharedResourceInUse".
 */
export interface SharedResourceInUse {
  /**
   * Its SAM kind, e.g. Guardrail.
   */
  kind: string;
  /**
   * Its name, or empty if the user may not read it.
   */
  name: string;
  /**
   * How many others use it.
   */
  otherUses: number;
  /**
   * Whether they stop working with it when it is no longer shared. The others keep it.
   */
  stops: boolean;
  /**
   * The kind and name of each resource that uses it, e.g. LLMClient hr_helper, that the user may know of.
   */
  usedBy: string[];
}
/**
 * The shared resources that an account uses: the response of ``GET /api/web/account/shared-in-use/``.
 *
 * The Account page requests it when the user turns ``useSharedResources`` off, and shows it as a warning before they
 * save, because the account would no longer be able to use them. ``resources`` has what the account and the accounts
 * under it use, because the setting applies to all of them. Those that would stop working come first. It is empty if
 * nothing would be affected.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SharedResourcesInUse".
 */
export interface SharedResourcesInUse {
  /**
   * The shared resources in use, those that stop first.
   */
  resources: SharedResourceInUse[];
}
/**
 * An account in the sharing diagram, beside the account whose sharing settings the user is changing.
 *
 * The ``accounts`` of a ``SharingGroup`` are these. The group says whether resources are shared, and in which
 * direction.
 *
 * **Fields**
 *
 * - ``accountNumber`` and ``name``: the account's number, e.g. ``1234-5678-9012``, and its company name.
 * - ``isPlatform``: whether it is the Smarter account, whose resources every account can use.
 * - ``isAbove``: whether it is above the account that the diagram is about, in the account tree.
 * - ``refusedBy``: for an account of a ``refused`` group, the name of the account whose ``useSharedResources`` is
 *   off and therefore refuses shared resources. That is the account that would use them, or one above it. It is
 *   empty if the user may not know its name.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SharingAccount".
 */
export interface SharingAccount {
  /**
   * The account's number, e.g. 1234-5678-9012.
   */
  accountNumber: string;
  /**
   * Whether it is above the account that the diagram is about.
   */
  isAbove: boolean;
  /**
   * Whether it is the Smarter account, which shares with every account.
   */
  isPlatform: boolean;
  /**
   * The account's company name.
   */
  name: string;
  /**
   * Of a refused account: the name of the one whose useSharedResources is off, which may be itself. Empty if the user may not know of it.
   */
  refusedBy: string;
}
/**
 * Accounts of the sharing diagram that have the same relation to the account that the diagram is about.
 *
 * A ``SharingSide`` has three groups. A group names only the first accounts, so that a diagram stays readable on a
 * platform with many.
 *
 * **Fields**
 *
 * - ``accounts``: at most 5 accounts, the Smarter account first, and then those highest in the account tree.
 * - ``more``: how many others there are that the user may know of.
 * - ``hasHidden``: whether there are also accounts that the user may not know of. Their number isn't given.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SharingGroup".
 */
export interface SharingGroup {
  /**
   * The first of those that the user may know of, at most 5.
   */
  accounts: SharingAccount[];
  /**
   * Whether there are others, that the user may not know of.
   */
  hasHidden: boolean;
  /**
   * How many more there are that the user may know of.
   */
  more: number;
}
/**
 * The effect of an account's sharing settings: the response of ``GET /api/web/account/sharing-map/``.
 *
 * The Account and Add New Account pages draw it as a diagram, and request it again whenever the user changes the
 * ``parent``, the ``shareScope`` or ``useSharedResources`` in the form. The settings don't need to be saved, and the
 * request saves nothing.
 *
 * ``uses`` has the accounts whose resources the account could use, besides its own. ``usedBy`` has the accounts that
 * could use its resources.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SharingMap".
 */
export interface SharingMap {
  usedBy: SharingSide;
  uses: SharingSide1;
}
/**
 * Which accounts can use the account's resources.
 */
export interface SharingSide {
  refused: SharingGroup1;
  shared: SharingGroup2;
  unshared: SharingGroup3;
}
/**
 * Those where resources are shared, but a useSharedResources that is off refuses them.
 */
export interface SharingGroup1 {
  /**
   * The first of those that the user may know of, at most 5.
   */
  accounts: SharingAccount[];
  /**
   * Whether there are others, that the user may not know of.
   */
  hasHidden: boolean;
  /**
   * How many more there are that the user may know of.
   */
  more: number;
}
/**
 * Those that share, and whose resources can be used.
 */
export interface SharingGroup2 {
  /**
   * The first of those that the user may know of, at most 5.
   */
  accounts: SharingAccount[];
  /**
   * Whether there are others, that the user may not know of.
   */
  hasHidden: boolean;
  /**
   * How many more there are that the user may know of.
   */
  more: number;
}
/**
 * The others in the same organization, that the user may know of: nothing is shared.
 */
export interface SharingGroup3 {
  /**
   * The first of those that the user may know of, at most 5.
   */
  accounts: SharingAccount[];
  /**
   * Whether there are others, that the user may not know of.
   */
  hasHidden: boolean;
  /**
   * How many more there are that the user may know of.
   */
  more: number;
}
/**
 * Whose resources the account can use, besides its own.
 */
export interface SharingSide1 {
  refused: SharingGroup1;
  shared: SharingGroup2;
  unshared: SharingGroup3;
}
/**
 * One half of the sharing diagram: the accounts whose resources an account can use, or those that can use its own.
 *
 * A ``SharingMap`` has two. Each sorts the other accounts into three groups:
 *
 * - ``shared``: resources are shared, and can be used.
 * - ``refused``: resources are offered, but can't be used, because the account that would use them, or one above it,
 *   has turned ``useSharedResources`` off.
 * - ``unshared``: the account is in the same organization, but nothing is shared. The accounts that the user may not
 *   know of are left out of this group without a mention, so its ``hasHidden`` is always false.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SharingSide".
 */
export interface SharingSide2 {
  refused: SharingGroup1;
  shared: SharingGroup2;
  unshared: SharingGroup3;
}
/**
 * The credentials with which a user signs in to the web console: the body of ``POST /api/web/account/login/``.
 *
 * The sign-in page sends it, and receives the console's new session. An unknown ``email`` and a wrong ``password``
 * get the same answer, an ``AccountErrors`` with the status ``400``, so that nobody can find out which addresses
 * have accounts. The answer to the right password of an account that hasn't been activated is ``403``.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SignInRequest".
 */
export interface SignInRequest {
  /**
   * The email address.
   */
  email: string;
  /**
   * The password.
   */
  password: string;
}
/**
 * The email address and password with which a visitor creates a user: the body of ``POST /api/web/account/register/``.
 *
 * The sign-up page sends it. The new user is inactive until they follow the link that Smarter emails to ``email``,
 * which is also their username. If Smarter refuses a value, the ``fieldErrors`` of the ``AccountErrors`` have the
 * reasons under ``email`` and ``password``. The endpoint answers ``404`` on a platform that doesn't allow visitors
 * to sign up.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "SignUpRequest".
 */
export interface SignUpRequest {
  /**
   * The email address, which is also the username.
   */
  email: string;
  /**
   * The password, which Django's password validators must accept.
   */
  password: string;
}
/**
 * An account to which a user belongs, in the list of their accounts on the Users page.
 *
 * A user can belong to several accounts, as an instructor does who teaches two class sections.
 *
 * It is one of the ``accounts`` of a ``UserDetail``. The page lets the signed-in user open the settings that the
 * user has in each account, or remove the user from it. ``isActive`` is about the account and not the user: the
 * Providers of an inactive account answer no prompts.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "UserAccount".
 */
export interface UserAccount {
  /**
   * The account number, e.g. 1234-5678-9012.
   */
  accountNumber: string;
  /**
   * Whether the account is active. An inactive one's Providers answer no prompts.
   */
  isActive: boolean;
  /**
   * The company name.
   */
  name: string;
}
/**
 * A user, and what the signed-in user may change of them: the response of ``/api/web/account/user-editor/``.
 *
 * The Users page requests it with ``GET`` to show a user, and receives it again from the ``POST`` that saves one,
 * and from ``POST /api/web/account/user-accounts/``. A staff user can see a user whom they may not change.
 *
 * **Fields**
 *
 * - ``user``: the user's values.
 * - ``account``: the account whose ``language``, ``isAccountAdmin`` and ``isTest`` are in ``user``. It is null if
 *   the user is in no account that the signed-in user administers.
 * - ``accounts``: the user's accounts that the signed-in user administers, by name. The user may belong to others,
 *   which aren't mentioned.
 * - ``canAddAccounts`` and ``canRemoveAccounts``: whether the signed-in user may add the user to another account, or
 *   remove them from one. A user is never removed from their only account.
 * - ``lockedFields``: the camelCase names of the values that the signed-in user may not change. The server refuses a
 *   request that changes one of them.
 * - ``isSelf``: whether it is the signed-in user themselves.
 * - ``canMakeSuperuser``: whether the signed-in user may choose the superuser role. Only a superuser may.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "UserDetail".
 */
export interface UserDetail {
  /**
   * The account that the last three values are about, or null for a user who has none.
   */
  account: NewUserAccount | null;
  /**
   * The accounts that the user belongs to, of those that the signed-in user administers, by name.
   */
  accounts: UserAccount[];
  /**
   * Whether there is another account that the signed-in user may add the user to.
   */
  canAddAccounts: boolean;
  /**
   * Whether the signed-in user may make the user a superuser.
   */
  canMakeSuperuser: boolean;
  /**
   * Whether the signed-in user may remove the user from an account. Never from their only one.
   */
  canRemoveAccounts: boolean;
  /**
   * The user's id.
   */
  id: number;
  /**
   * Whether it is the signed-in user.
   */
  isSelf: boolean;
  /**
   * The fields that the signed-in user may not change, by their camelCase names.
   */
  lockedFields: string[];
  user: ExistingUser2;
}
/**
 * The user's values.
 */
export interface ExistingUser2 {
  /**
   * The email address.
   */
  email: string;
  /**
   * The first name.
   */
  firstName: string;
  /**
   * Whether the user administers the account, and only this one.
   */
  isAccountAdmin: boolean;
  /**
   * Whether the user can sign in.
   */
  isActive: boolean;
  /**
   * Whether the user is for tests: they get no emails, and the platform's unit tests delete them.
   */
  isTest: boolean;
  /**
   * The language of the emails that the account sends them, e.g. en.
   */
  language: string;
  /**
   * The last name.
   */
  lastName: string;
  /**
   * A new password, or empty to keep the user's own. Always empty in a response.
   */
  password: string;
  /**
   * What the user may do.
   */
  role: "user" | "staff" | "superuser";
  /**
   * The username, which never changes.
   */
  username: string;
}
/**
 * One thing that a user may or may not do, such as managing the users of an account, with the reason.
 *
 * A ``UserPermissionMap`` has one of each ``kind``. The Users page draws them as a diagram, which shows an
 * administrator what a user's role and settings amount to.
 *
 * **Fields**
 *
 * - ``kind``: what the user may do. ``own_resources`` is to use their own resources, and ``shared_resources`` those
 *   that other accounts share with theirs. ``manage_resources`` is to manage every resource of an account,
 *   ``manage_users`` to add and change its users, and ``manage_accounts`` to change the settings of the accounts
 *   under theirs. ``django_admin`` is to open the Django admin site, and ``everything`` to read and change
 *   everything.
 * - ``state``: ``granted``, ``denied``, or ``blocked`` for something that the user could do if they weren't
 *   inactive.
 * - ``reason``: for a permission that is granted, what grants it: ``member``, ``superuser``, ``staff`` or
 *   ``account_admin``. For one that is blocked, ``inactive``. For one that is denied, the setting that the user
 *   would need, ``needs_admin``, ``needs_staff`` or ``needs_superuser``, or ``none`` if there is nothing to which it
 *   could apply.
 * - ``scope``: the accounts to which it applies.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "UserPermission".
 */
export interface UserPermission {
  /**
   * What it is: use their own resources, use those that other accounts share with theirs, manage every resource of an account, add and change users, change the settings of the accounts under theirs, open the Django admin site, or read and change everything.
   */
  kind:
    | "own_resources"
    | "shared_resources"
    | "manage_resources"
    | "manage_users"
    | "manage_accounts"
    | "django_admin"
    | "everything";
  /**
   * Why: what grants it (member, superuser, staff, account_admin), what blocks it (inactive), or what denies it: nothing to grant (none), or the setting that it needs (needs_admin, needs_staff, needs_superuser).
   */
  reason:
    | "member"
    | "superuser"
    | "staff"
    | "account_admin"
    | "inactive"
    | "none"
    | "needs_admin"
    | "needs_staff"
    | "needs_superuser";
  scope: PermissionScope1;
  /**
   * Granted; blocked, because the user may not sign in; or denied, by their role and switches.
   */
  state: "granted" | "blocked" | "denied";
}
/**
 * The accounts where it is granted, or would be.
 */
export interface PermissionScope1 {
  /**
   * The first of the accounts that the signed-in user may know of, at most 5.
   */
  accounts: NewUserAccount[];
  /**
   * Whether there are others, that the signed-in user may not know of.
   */
  hasHidden: boolean;
  /**
   * Whether it is every account on the platform: a superuser's.
   */
  isEverywhere: boolean;
  /**
   * How many more there are that the signed-in user may know of.
   */
  more: number;
}
/**
 * What a user may do with some permission settings: the response of ``GET /api/web/account/user-permission-map/``.
 *
 * The Users page draws it as a diagram, and requests it again whenever the form's role, Active, Account admin or
 * Test user changes. The settings don't need to be saved, and the request saves nothing. A setting that the
 * signed-in user couldn't save is refused.
 *
 * **Fields**
 *
 * - ``accounts``: the user's accounts that the signed-in user administers, by name.
 * - ``hiddenAccounts``: how many other accounts the user belongs to.
 * - ``permissions``: what the user may and may not do, one of each kind. They take the hidden accounts into account.
 *
 * This interface was referenced by `SmarterWebConsoleSessionContract`'s JSON-Schema
 * via the `definition` "UserPermissionMap".
 */
export interface UserPermissionMap {
  /**
   * The accounts that the user belongs to, of those that the signed-in user administers, by name.
   */
  accounts: PermissionAccount[];
  /**
   * How many other accounts the user belongs to.
   */
  hiddenAccounts: number;
  /**
   * What the user may and may not do, one of each kind.
   */
  permissions: UserPermission[];
}
