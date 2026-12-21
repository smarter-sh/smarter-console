import packageJson from "../package.json" with { type: "json" };

export const projectName = packageJson.name;
export const projectVersion = packageJson.version;
export const loggerPrefix = `[Smarter ${projectName} v${projectVersion}]`;

/** The default lifetime of the chat session and debug cookies: one day, in milliseconds. */
export const DEFAULT_COOKIE_EXPIRATION = 1000 * 60 * 60 * 24;

/** The cookie in which the chat keeps a visitor's random id, once the page says that they agreed to a profile. */
export const VISITOR_COOKIE_NAME = "smarter_visitor";

/** The visitor cookie's lifetime: two years, in milliseconds, the longest that an LLMClient may keep a profile. */
export const VISITOR_COOKIE_EXPIRATION = 1000 * 60 * 60 * 24 * 730;
