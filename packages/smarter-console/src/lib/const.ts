/** The console's constants. */
import packageJson from "../../package.json";

/** The client name and version that the console sends to the backend in its X-Smarter-* headers. */
export const projectName = packageJson.name;
export const projectVersion = packageJson.version;

/** The prefix of the console's own log messages. */
export const loggerPrefix = `[${projectName}]`;

/** The backend's session api, which tells the console who is using it. See smarter.apps.backoffice.console.session. */
export const SESSION_API_URL = "/api/web/session/";

/** The console's sign-in route. */
export const LOGIN_PATH = "/login";

/** The page of an account that isn't active, which the social sign-in pipeline redirects to as well. */
export const INACTIVE_PATH = "/account/inactive";

/** The console's dashboard, its home. */
export const DASHBOARD_PATH = "/dashboard";

/** The CLI Activity page, and its api. See smarter.apps.backoffice.console.views.cli_activity and smarter.apps.backoffice.api.web.cli. */
export const CLI_ACTIVITY_PATH = "/dashboard/cli-activity";
export const CLI_REPORTS_API_URL = "/api/web/cli/reports/";

/** The Reports page: every usage report in one place. See smarter.apps.backoffice.console.views.reports and lib/reports. */
export const REPORTS_PATH = "/dashboard/reports";

/** The Account page, for staff and superusers. See smarter.apps.core.account.views.edit_account and lib/editor. */
export const ACCOUNT_PATH = "/account";

/** The Users page, for staff and superusers. See smarter.apps.core.account.views.edit_users and lib/editor. */
export const USERS_PATH = "/account/users";

/** The Users page's query parameter that has the id of the user to open, rather than the signed-in one. */
export const USER_PARAMETER = "user";

/** The Add New User page, for staff and superusers. See smarter.apps.core.account.views.add_users and lib/newUsers. */
export const ADD_USERS_PATH = "/account/users/add";

/** The pages' query parameter that has the number of the account to open, or to start with. */
export const ACCOUNT_PARAMETER = "account";

/** The Add New Account page, for staff and superusers. See smarter.apps.core.account.views.add_accounts and lib/newAccounts. */
export const ADD_ACCOUNTS_PATH = "/account/add";

/** The Extensions console, and its api. See smarter.apps.backoffice.llmtool.extension. */
export const EXTENSIONS_PATH = "/extensions";
export const EXTENSIONS_API_URL = "/api/web/llmtool/extensions/";

/**
 * The Approvals page, of the tool calls that wait for an approver, and its api. See
 * smarter.apps.backoffice.llmtool.views.approvals and smarter.apps.backoffice.llmtool.api.web.approvals.
 */
export const APPROVALS_PATH = "/llm-tools/approvals";
export const APPROVALS_API_URL = "/api/web/llmtool/approvals/";

/** App Builder: the user's projects, and a project's page beneath it. See smarter.apps.frontoffice.appbuilder. */
export const APP_BUILDER_PATH = "/app-builder";
export const APP_BUILDER_API_URL = "/api/web/appbuilder/projects/";

/** The query parameter that carries the route to return to after signing in. */
export const NEXT_PARAMETER = "next";

/** The doodle of the day, which the sign-in pages show. See smarter.apps.frontoffice.doodle.api.v1. */
export const DOODLE_API_URL = "/api/v1/doodles/today/";

/** The page of one doodle, /doodles/<date>/<region>/, which the dashboard's Newest Doodles link to. */
export const DOODLES_PATH = "/doodles";

/**
 * The url of one approved doodle, by its day and region, which answers as DOODLE_API_URL does, or 404.
 *
 * @param date - The doodle's day, e.g. 2026-11-03.
 * @param region - The doodle's region, e.g. latam.
 * @returns The url, e.g. /api/v1/doodles/2026-11-03/latam/.
 */
export function doodleApiUrl(date: string, region: string): string {
  return `/api/v1/doodles/${encodeURIComponent(date)}/${encodeURIComponent(region)}/`;
}

/** The plain scene that the doodle shows until the day's arrives. See smarter.apps.frontoffice.doodle.const.BASE_SCENE_STATIC_PATH. */
export const DOODLE_BASE_IMAGE_URL = "/static/doodle/base.svg";
