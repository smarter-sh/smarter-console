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
 * The response of ``GET`` and ``POST /api/web/account/account-editor/``: an account, as the Account page shows it.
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
 * A request that was refused, with why.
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
 * A request that succeeded, with a message for the user.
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
 * The body of ``POST /api/web/account/activation-resend/``.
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
 * An account that the user may add users to, and put a new account under.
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
 * An account that the user may add users to.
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
 * The response of ``GET /api/web/account/administered-accounts/``: the accounts that match what the user typed.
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
 * The body of ``POST /api/web/account/user-accounts/``, which answers with a UserDetail.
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
 * A user's values, as the Users page's form has them.
 *
 * The last three are about the user's place in one account.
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
 * The body of ``POST /api/web/account/find-users/``.
 *
 * A POST, so that names and addresses stay out of urls.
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
 * A user that the Users page suggests.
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
 * The response of ``POST /api/web/account/find-users/``: the users that match what the user typed.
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
 * The response of ``GET /api/web/account/user-accounts/``: what removing a user from an account would do.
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
 * How many resources of one kind a user owns in an account.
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
 * An account to create, as a row of the Add New Account page has it.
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
 * What a new account has until the user chooses otherwise: the platform's regional settings.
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
 * What creating an account did, or would do.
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
 * The response of ``GET /api/web/account/new-accounts/``: the choices on the Add New Account page.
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
 * The body of ``POST /api/web/account/new-accounts/``.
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
 * The response of ``POST /api/web/account/new-accounts/``.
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
 * The body of ``POST /api/web/account/password-reset/<uidb64>/<token>/``.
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
 * A user to add to an account, as a row of the Add New User page has them.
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
 * What adding a user did, or would do.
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
 * The response of ``GET /api/web/account/new-users/``: what the user may do on the Add New User page.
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
 * The body of ``POST /api/web/account/new-users/``.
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
 * The response of ``POST /api/web/account/new-users/``.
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
 * The body of ``POST /api/web/account/password-reset-request/``.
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
 * An account that a user belongs to, in the diagram of their permissions.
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
 * The accounts in which a user has a permission.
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
 * A state, province or other region of a country, as ISO 3166-2 has it.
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
 * The response of ``GET /api/web/account/regions/``: the regions of a country.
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
 * The body of ``POST /api/web/account/user-editor/``.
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
 * A resource that another account shares, and what uses it in an account and those under it.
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
 * The response of ``GET /api/web/account/shared-in-use/``: what turning useSharedResources off would unshare.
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
 * An account in the diagram of what another one's sharing settings result in.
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
 * Accounts between which and another one sharing does the same.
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
 * The response of ``GET /api/web/account/sharing-map/``: what an account's sharing settings result in.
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
 * One side of the diagram: whose resources an account can use, or who can use its own.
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
 * The body of ``POST /api/web/account/login/``.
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
 * The body of ``POST /api/web/account/register/``.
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
 * An account that a user belongs to, as the Users page lists it.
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
 * The response of ``GET`` and ``POST /api/web/account/user-editor/``: a user, as the Users page shows them.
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
 * One thing that a user may, or may not, do, in the diagram of their permissions.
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
 * The response of ``GET /api/web/account/user-permission-map/``: what a user's permission settings result in.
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
