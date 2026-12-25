/** App Builder's constants. */

/** The pages' documentation. */
export const DOCS_URL = "https://docs.smarter.sh/smarter-framework/smarter-app-builder.html";

/** How to install the smarter command. */
export const CLI_URL = "https://smarter.sh/cli";

/** The console's page that lists the LLM providers. */
export const PROVIDERS_URL = "/provider/";

/** The source code of the smarter command. */
export const CLI_SOURCE_URL = "https://github.com/smarter-sh/smarter-cli";

/** The console's page that lists the user's API keys. */
export const API_KEYS_URL = "/authtoken/";

/** The video about git and GitHub that the guide links to, or empty until there is one. */
export const GIT_VIDEO_URL: string = "";

/** The editor's tab of the guide to git and GitHub, in place of a file's path, which never has a colon. */
export const GIT_GUIDE_TAB = "smarter:git";

/** The editor's tab of the page that connects a folder. */
export const FOLDER_GUIDE_TAB = "smarter:folder";

/** The key under which the browser remembers that the person closed the guide, which then doesn't open by itself. */
export const GIT_GUIDE_CLOSED_STORAGE_KEY = "smarter-app-builder.git-guide-closed";

/** The key under which the browser remembers the documents' width beside the chat. */
export const DOCUMENTS_WIDTH_STORAGE_KEY = "smarter-app-builder.documents-width";

/** The key under which the browser remembers the file tree's width beside the viewer. */
export const TREE_WIDTH_STORAGE_KEY = "smarter-app-builder.tree-width";

/** The key under which the browser remembers that the person closed the hint about the microphone and the files. */
export const CHAT_HINT_CLOSED_STORAGE_KEY = "smarter-app-builder.chat-hint-closed";

/** Which run of App Builder's team the person has closed the plan of, by its id. */
export const TEAM_CLOSED_STORAGE_KEY = "smarter-app-builder-team-closed";
