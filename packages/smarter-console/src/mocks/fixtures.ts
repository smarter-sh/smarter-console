/**
 * Sessions, as GET /api/web/session/ returns them, for the stories and tests. src/contract.test.ts checks
 * them against the backend's schema, so that no test passes against data that the backend never sends.
 */
import type {
  AccountDetail,
  AdministeredAccount,
  ConsoleSession,
  ConsoleSidebar,
  NewAccountsOptions,
  NewUsersOptions,
  Regions,
  SharedResourcesInUse,
  SharingAccount,
  SharingGroup,
  SharingMap,
  UserDetail,
  UserPermission,
  UserPermissionMap,
} from "@/contract.gen";

const branding: ConsoleSession["branding"] = {
  productName: "The Smarter Project",
  productDescription: "An open source, no-code AI authoring platform designed for instructional use.",
  corporateName: "The Smarter Project",
  corporateAddress: "",
  supportEmail: "support@example.com",
  supportPhoneNumber: "",
  supportHours: "",
  primaryContact: "",
  contactUrl: "https://example.com/contact/",
  copyright: "© 2023-2026 The Smarter Project. All rights reserved.",
  urlFacebook: "",
  urlTwitter: "",
  urlLinkedin: "",
  urlSlack: "",
  logoUrl: "https://cdn.example.com/images/logo/smarter-crop.png",
  marketingSiteUrl: "https://example.com/",
  projectWebsiteUrl: "https://smarter.sh",
  projectDocsUrl: "https://docs.smarter.sh",
  legalUrl: "https://example.com/legal",
  environmentUrl: "http://localhost:9357/",
};

/** What a visitor who isn't signed in gets. */
/** The sidebar's links of a user who isn't staff, on a platform without proxies, vectorstores or the terminal. */
export const userSidebar: ConsoleSidebar = {
  dashboard: "/dashboard/",
  promptPassthrough: "/proxy/passthrough/",
  manifestDropZone: "/dashboard/dropzone/",
  terminal: null,
  providers: "/provider/",
  proxies: null,
  llmhost: "/llmhost/",
  llmhostcompute: "/llmhost/compute/",
  workbench: "/workbench/",
  orchestrators: "/orchestrator/",
  apiKeys: "/authtoken/",
  cliActivity: "/dashboard/cli-activity/",
  reports: "/dashboard/reports/",
  customDomains: "/customdomain/",
  extensions: "/extensions/",
  plugins: "/llm-tools/",
  approvals: "/llm-tools/approvals/",
  appBuilder: "/app-builder/",
  mcpclients: "/mcpclient/",
  connections: "/connection/",
  vectorsearches: "/vectorsearch/",
  vectorstores: null,
  databases: "/storage/",
  fileStores: "/storage/file-stores/",
  budgets: "/budget/",
  guardrails: "/guardrail/",
  interviews: "/interview/",
  catalogs: "/catalog/",
  secrets: "/secret/",
  exampleManifests: "/docs/manifests/",
  openapi: "/docs/openapi/",
  jsonSchemas: "/docs/json-schemas/",
  infrastructureResources: null,
  account: null,
  users: null,
  admin: null,
};

export const visitorSession: ConsoleSession = {
  isAuthenticated: false,
  version: "0.42.11",
  branding,
  signIn: { google: true, github: false, signUp: true, footerLinks: false, doodle: false },
  language: {
    current: "en",
    bidi: false,
    languages: [
      { code: "en", name: "English" },
      { code: "es", name: "Español" },
    ],
  },
  cookies: { csrfCookieName: "csrftoken", sessionCookieName: "sessionid", cookieDomain: "localhost" },
  flags: {
    connection: true,
    customdomain: true,
    guardrail: true,
    interview: true,
    catalog: true,
    llmclient: true,
    llmhost: true,
    llmtool: true,
    mcpclient: true,
    orchestrator: true,
    provider: true,
    proxy: false,
    secret: true,
    vectorsearch: true,
    vectorstore: true,
    storage: true,
    manifestDropZone: true,
    terminal: false,
    passthrough: true,
    serverLogs: true,
    didYouKnow: true,
    reactDebugMode: false,
  },
  samKinds: ["ApiConnection", "LLMClient", "Secret"],
  user: null,
  account: null,
  onboarding: null,
  welcome: null,
  badges: null,
  sidebar: null,
};

/** What a signed-in user gets. */
export const userSession: ConsoleSession = {
  ...visitorSession,
  isAuthenticated: true,
  user: {
    username: "ada",
    email: "ada@example.com",
    firstName: "Ada",
    lastName: "Lovelace",
    isSuperuser: false,
    isStaff: false,
    administersAccount: false,
    profileImageUrl: "/static/images/avatar.png",
    userProfileCount: 1,
  },
  account: { accountNumber: "3141-5926-5359", name: "Analytical Engines" },
  onboarding: { enabled: true, seen: [] },
  // closed, so that each page's test needn't answer its api: a test of the dialog opens it.
  welcome: { showAtStartup: true, show: false },
  badges: { extensionUpdates: 0 },
  sidebar: userSidebar,
};

/** What a staff user gets: a user's session, with the items for staff. */
export const staffSession: ConsoleSession = {
  ...userSession,
  user: { ...userSession.user!, isStaff: true, administersAccount: true },
  sidebar: { ...userSidebar, account: "/account/", users: "/account/users/", admin: "/admin/" },
};

/** What a staff user of two accounts may do on the Add New User page, as GET /api/web/account/new-users/ returns it. */
export const newUsersOptions: NewUsersOptions = {
  account: { accountNumber: "3141-5926-5359", name: "Analytical Engines" },
  canChooseAccount: true,
  canAddSuperusers: false,
  sendsPasswordEmail: false,
  maxUsers: 50,
};

/** A staff user's choices on the Add New Account page, as GET /api/web/account/new-accounts/ returns them. */
export const newAccountsOptions: NewAccountsOptions = {
  everyone: null,
  defaults: { country: "US", language: "en", timezone: "UTC", currency: "USD" },
  countries: ["CA", "GB", "US"],
  timezones: ["America/New_York", "America/Vancouver", "UTC"],
  currencies: ["CAD", "GBP", "USD"],
};

/** Some countries' regions, as GET /api/web/account/regions/ returns them. */
export const countryRegions: Record<string, Regions> = {
  CA: {
    regions: [
      { code: "AB", name: "Alberta" },
      { code: "BC", name: "British Columbia" },
    ],
  },
  US: { regions: [{ code: "WA", name: "Washington" }] },
};

/** The accounts of a staff user of two, as GET /api/web/account/administered-accounts/ suggests them. */
export const administeredAccounts: AdministeredAccount[] = [
  { accountNumber: "3141-5926-5359", name: "Analytical Engines", ancestors: [] },
  {
    accountNumber: "1414-2135-6237",
    name: "Engines IT",
    ancestors: [{ accountNumber: "3141-5926-5359", name: "Analytical Engines" }],
  },
];

/** A staff user's own account, as GET /api/web/account/account-editor/ returns it. */
export const accountDetail: AccountDetail = {
  account: {
    companyName: "Engines IT",
    accountNumber: "1414-2135-6237",
    parent: "3141-5926-5359",
    shareScope: "3141-5926-5359",
    useSharedResources: true,
    isActive: true,
    country: "US",
    language: "en",
    timezone: "UTC",
    currency: "USD",
    phoneNumber: "",
    address1: "",
    address2: "",
    city: "Seattle",
    state: "Washington",
    postalCode: "",
  },
  lockedFields: ["accountNumber", "isActive", "parent"],
  parentLabel: "",
  shareScopeLabel: "",
  note: "",
  canAddUsers: true,
};

const accountFields = Object.keys(accountDetail.account);

/** A staff user's own account, which they can't change. */
export const ownAccountDetail: AccountDetail = {
  ...accountDetail,
  lockedFields: accountFields,
  note: "You can see your own account, but not change it. A superuser can, and so can staff who belong to an account above it.",
};

/** An account under a staff user's own, to which they don't belong. */
export const accountBelowDetail: AccountDetail = {
  ...accountDetail,
  lockedFields: accountFields.filter((field) => field !== "useSharedResources"),
  note: "This account is under yours, but you don't belong to it. You can only change whether it uses shared resources.",
  canAddUsers: false,
};

/** What an account uses that others share, as GET /api/web/account/shared-in-use/ returns it. */
export const sharedResourcesInUse: SharedResourcesInUse = {
  resources: [
    { kind: "LLMClient", name: "it_help_desk", usedBy: ["Orchestrator onboarding"], otherUses: 0, stops: true },
    { kind: "Guardrail", name: "pii_redaction", usedBy: ["LLMClient tutor"], otherUses: 2, stops: false },
    { kind: "Plugin", name: "", usedBy: [], otherUses: 1, stops: false },
  ],
};

const sharingAccount: SharingAccount = {
  accountNumber: "",
  name: "",
  isPlatform: false,
  isAbove: false,
  refusedBy: "",
};
const platformAccount = { ...sharingAccount, accountNumber: "0000-0000-0001", name: "Smarter", isPlatform: true };
const companyAccount = {
  ...sharingAccount,
  accountNumber: "3141-5926-5359",
  name: "Analytical Engines",
  isAbove: true,
};
const securityAccount = { ...sharingAccount, accountNumber: "2236-0679-7749", name: "Engines Security" };
const accountingAccount = { ...sharingAccount, accountNumber: "1732-0508-0756", name: "Engines Accounting" };
const hrAccount = { ...sharingAccount, accountNumber: "2645-7513-1106", name: "Engines HR", refusedBy: "Engines HR" };
const recruitingAccount = { ...hrAccount, accountNumber: "3316-6247-9035", name: "Engines Recruiting" };

/** A group of the sharing diagram. */
export function sharingGroup(accounts: SharingAccount[] = [], more = 0, hasHidden = false): SharingGroup {
  return { accounts, more, hasHidden };
}

/**
 * What an account's sharing settings result in, as GET /api/web/account/sharing-map/ returns it: Engines Security shares
 * with the whole company, and Engines HR refuses what is shared.
 *
 * @param shareScope - Who the account shares with: nobody, the accounts under it, of which there are none, or all the
 * company.
 * @param useSharedResources - Whether it can use what other accounts share.
 */
export function sharingMap(shareScope: string, useSharedResources: boolean): SharingMap {
  const refusing = sharingGroup(useSharedResources ? [] : [{ ...securityAccount, refusedBy: "Engines IT" }]);
  const uses = {
    shared: sharingGroup(useSharedResources ? [platformAccount, securityAccount] : [platformAccount]),
    refused: refusing,
    unshared: sharingGroup([companyAccount, accountingAccount]),
  };
  const company = [companyAccount, accountingAccount, securityAccount];
  if (shareScope === "" || shareScope === "self") {
    const unshared = sharingGroup([...company, hrAccount, recruitingAccount]);
    return { uses, usedBy: { shared: sharingGroup(), refused: sharingGroup(), unshared } };
  }
  const refused = sharingGroup([hrAccount, recruitingAccount]);
  return { uses, usedBy: { shared: sharingGroup(company, 4, true), refused, unshared: sharingGroup() } };
}

/**
 * What a user's permission settings result in, as GET /api/web/account/user-permission-map/ returns it, for a user of
 * Analytical Engines, where the form is, and the inactive Engines IT, who is in one more account that the signed-in
 * user can't see. Engines Security shares with them, and Engines HR is under Analytical Engines.
 *
 * @param settings - The form's settings.
 */
export function userPermissionMap(
  settings: Pick<UserDetail["user"], "role" | "isActive" | "isAccountAdmin" | "isTest">,
): UserPermissionMap {
  const { role, isActive, isAccountAdmin, isTest } = settings;
  const engines = { accountNumber: "3141-5926-5359", name: "Analytical Engines" };
  const it = { accountNumber: "1414-2135-6237", name: "Engines IT" };
  const scope = (accounts: (typeof engines)[], more = 0, hasHidden = false) => ({
    isEverywhere: false,
    accounts,
    more,
    hasHidden,
  });
  const nowhere = scope([]);
  const everywhere = { ...nowhere, isEverywhere: true };
  const isStaff = role !== "user";
  const isSuperuser = role === "superuser";
  const administers = (isAdmin: boolean) => {
    if (isSuperuser) return "superuser" as const;
    if (isStaff) return "staff" as const;
    return isAdmin ? ("account_admin" as const) : ("no" as const);
  };
  function byRole(kind: UserPermission["kind"], staffScope: UserPermission["scope"]): UserPermission {
    if (isSuperuser)
      return { kind, state: "granted", reason: "superuser", scope: kind === "django_admin" ? nowhere : everywhere };
    if (isStaff) return { kind, state: "granted", reason: "staff", scope: staffScope };
    return { kind, state: "denied", reason: "needs_staff", scope: nowhere };
  }
  let manageResources: UserPermission = {
    kind: "manage_resources",
    state: "denied",
    reason: "needs_admin",
    scope: nowhere,
  };
  if (isSuperuser) manageResources = { ...manageResources, state: "granted", reason: "superuser", scope: everywhere };
  else if (isStaff)
    manageResources = { ...manageResources, state: "granted", reason: "staff", scope: scope([engines, it], 0, true) };
  else if (isAccountAdmin)
    manageResources = { ...manageResources, state: "granted", reason: "account_admin", scope: scope([engines]) };
  const permissions: UserPermission[] = [
    { kind: "own_resources", state: "granted", reason: "member", scope: scope([engines, it], 0, true) },
    isSuperuser
      ? { kind: "shared_resources", state: "granted", reason: "superuser", scope: everywhere }
      : {
          kind: "shared_resources",
          state: "granted",
          reason: "member",
          scope: scope(
            [
              { accountNumber: "0000-0000-0001", name: "Smarter" },
              { accountNumber: "2236-0679-7749", name: "Engines Security" },
            ],
            2,
          ),
        },
    manageResources,
    byRole("manage_users", scope([engines, it])),
    byRole("manage_accounts", scope([{ accountNumber: "2645-7513-1106", name: "Engines HR" }])),
    byRole("django_admin", nowhere),
    isSuperuser
      ? { kind: "everything", state: "granted", reason: "superuser", scope: everywhere }
      : { kind: "everything", state: "denied", reason: "needs_superuser", scope: nowhere },
  ];
  return {
    accounts: [
      { ...engines, isShown: true, isActive: true, administers: administers(isAccountAdmin), isTest },
      { ...it, isShown: false, isActive: false, administers: administers(false), isTest: false },
    ],
    hiddenAccounts: 1,
    permissions: isActive
      ? permissions
      : permissions.map((permission) =>
          permission.state === "granted" ? { ...permission, state: "blocked", reason: "inactive" } : permission,
        ),
  };
}

/** A staff user of two accounts, as GET /api/web/account/user-editor/ returns their own user. */
export const userDetail: UserDetail = {
  id: 7,
  user: {
    username: "ann",
    email: "ann@example.com",
    firstName: "Ann",
    lastName: "Babbage",
    password: "",
    role: "staff",
    isActive: true,
    language: "en",
    isAccountAdmin: false,
    isTest: false,
  },
  account: { accountNumber: "3141-5926-5359", name: "Analytical Engines" },
  accounts: [
    { accountNumber: "3141-5926-5359", name: "Analytical Engines", isActive: true },
    { accountNumber: "1414-2135-6237", name: "Engines IT", isActive: false },
  ],
  canAddAccounts: false,
  canRemoveAccounts: false,
  lockedFields: ["isAccountAdmin", "isActive", "isTest", "role", "username"],
  isSelf: true,
  canMakeSuperuser: false,
};

/** An ordinary user of one account, whom the staff user may change. */
export const memberDetail: UserDetail = {
  ...userDetail,
  id: 8,
  user: {
    ...userDetail.user,
    username: "ada",
    email: "ada@example.com",
    firstName: "Ada",
    lastName: "Lovelace",
    role: "user",
  },
  accounts: [{ accountNumber: "3141-5926-5359", name: "Analytical Engines", isActive: true }],
  canAddAccounts: true,
  lockedFields: ["username"],
  isSelf: false,
};

/** A superuser of two accounts, as they see themselves: only their username is locked. */
export const superuserDetail: UserDetail = {
  ...userDetail,
  id: 10,
  user: { ...userDetail.user, username: "barbara", email: "barbara@example.com", role: "superuser" },
  canAddAccounts: true,
  canRemoveAccounts: true,
  lockedFields: ["username"],
  canMakeSuperuser: true,
};

/** Another staff user, who is read-only to them. */
export const readOnlyDetail: UserDetail = {
  ...memberDetail,
  id: 9,
  canAddAccounts: false,
  user: { ...memberDetail.user, username: "grace", email: "", firstName: "", lastName: "", role: "staff" },
  lockedFields: Object.keys(memberDetail.user),
};
