/**
 * The paths of the console's tool pages, and their apis. See routes/ToolPages and
 * smarter.apps.backoffice.dashboard.views.dropzone and terminal_emulator, and smarter.apps.backoffice.proxy.views.passthrough.
 */
export const DROPZONE_PATH = "/dashboard/dropzone";
export const PASSTHROUGH_PATH = "/proxy/passthrough";
export const TERMINAL_PATH = "/dashboard/terminal";

export const toolUrls = {
  /** The cli api's apply, with which the Apply Manifest page applies its manifest. */
  apply: "/api/v1/cli/apply/",
  /**
   * The repository apply api, with which the Apply Manifest page applies every manifest of a GitHub repository;
   * a run's detail is <repositoryApply><id>/. See smarter.apps.backoffice.api.web.repository_apply.
   */
  repositoryApply: "/api/web/repository-apply/",
  /**
   * The Prompt Passthrough's api, to which it appends a Proxy's name and a path, with the session's cookie and
   * CSRF token. See smarter.apps.backoffice.proxy.api.web.passthrough.
   */
  passthrough: "/api/web/proxy/passthrough/",
  /** The Proxy app's list api, whose Proxies the Prompt Passthrough offers. */
  proxies: "/api/web/proxy/listview/",
  /** The user's server log stream, for the Prompt Passthrough's Server Logs tab. */
  logStream: "/api/web/dashboard/logs/stream/",
  /** The ticket api, whose ticket opens the Terminal's WebSocket. */
  terminalTicket: "/api/web/dashboard/terminal/ticket/",
};
