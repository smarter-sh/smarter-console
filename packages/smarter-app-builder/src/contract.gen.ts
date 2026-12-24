/**
 * The App Builder api contract: generated from contract/app-builder.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The requests and responses of the web console's App Builder page. Generated from smarter.apps.frontoffice.appbuilder.api.web.contract; do not edit.
 */
export interface SmarterAppBuilderApiContract {
  [k: string]: unknown;
}
/**
 * What became of applying one manifest.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppApplyItem".
 */
export interface AppApplyItem {
  kind: string;
  /**
   * Why it was skipped or failed, or empty.
   */
  message: string;
  name: string;
  path: string;
  status: "applied" | "skipped" | "failed";
  /**
   * Where the person tries an LLMClient, in the workbench, or empty.
   */
  url: string;
}
/**
 * The body of a request to apply some of the app's manifests.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppApplyRequest".
 */
export interface AppApplyRequest {
  /**
   * The paths of the manifests that the person agreed to apply, in any order.
   *
   * @minItems 1
   * @maxItems 100
   */
  manifests: [string, ...string[]];
}
/**
 * The answer to a request to apply manifests.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppApplyResult".
 */
export interface AppApplyResult {
  /**
   * In the order in which they were applied.
   */
  results: AppApplyItem[];
}
/**
 * What the page's Smarter Chat needs to continue the project's conversation.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppChat".
 */
export interface AppChat {
  /**
   * The path of the chat api of App Builder's LLMClient.
   */
  apiUrl: string;
  llm: AppLlm;
  /**
   * The key of the project's own chat session.
   */
  sessionKey: string;
}
/**
 * Which LLM answers in App Builder's chat, and who may choose another: it is the same one for everybody.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppLlm".
 */
export interface AppLlm {
  contactEmail: string;
  /**
   * The platform's technical point of contact.
   */
  contactName: string;
  /**
   * The platform's contact page, or empty.
   */
  contactUrl: string;
  /**
   * The page on which the person may change it, or empty for a person who may not.
   */
  manifestUrl: string;
  /**
   * The Provider's model.
   */
  model: string;
  /**
   * The Provider's name, e.g. openai.
   */
  provider: string;
  /**
   * The username of the Provider's owner, or empty if the person has no active Provider of this name.
   */
  providerOwner: string;
}
/**
 * One of the app's files, with its text.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileContent".
 */
export interface AppFileContent {
  content: string;
  path: string;
}
/**
 * A file of the app's repository, as the page's file tree lists it.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileItem".
 */
export interface AppFileItem {
  /**
   * Its path in the app's repository, e.g. docs/Design.md.
   */
  path: string;
  /**
   * How a manifest compares with the platform: see AppManifestItem. Null for any other file.
   */
  state: ("new" | "modified" | "applied" | "deleted") | null;
}
/**
 * The body of a request to read one of the app's files.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileRequest".
 */
export interface AppFileRequest {
  path: string;
}
/**
 * The person's folder, on their own computer.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFolder".
 */
export interface AppFolder {
  /**
   * How many commits aren't pushed.
   */
  ahead: number;
  /**
   * How many commits of the remote repository's aren't pulled.
   */
  behind: number;
  branch: string;
  changes: AppGitChange[];
  /**
   * The command that says whose API key was saved.
   */
  checkCommand: string;
  computer: string;
  /**
   * The command that saves an API key on the computer, with YOUR_API_KEY for the key.
   */
  configureCommand: string;
  /**
   * The files that changed both there and here.
   */
  conflicts: string[];
  /**
   * The command that connects a folder.
   */
  connectCommand: string;
  hasCommits: boolean;
  hasRemote: boolean;
  /**
   * Whether smarter app connect runs there now.
   */
  isConnected: boolean;
  /**
   * The folder's name, or that of the last one, or empty if there never was one.
   */
  name: string;
}
/**
 * A file of the folder that differs from the last commit.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppGitChange".
 */
export interface AppGitChange {
  /**
   * git's own letters for it, e.g. M, A, D or ??.
   */
  code: string;
  path: string;
}
/**
 * The body of a request to run git in the person's folder.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppGitRequest".
 */
export interface AppGitRequest {
  command: "commit" | "push" | "pull";
  /**
   * What the commit is about.
   */
  message: string;
}
/**
 * What became of it.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppGitResult".
 */
export interface AppGitResult {
  /**
   * Why it didn't succeed, or empty.
   */
  message: string;
  /**
   * What git printed.
   */
  output: string;
  succeeded: boolean;
}
/**
 * A manifest of the app, compared with the platform.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppManifestItem".
 */
export interface AppManifestItem {
  /**
   * The manifest, as YAML, or empty for one that was deleted.
   */
  content: string;
  /**
   * Why the last attempt to apply it failed, or empty.
   */
  error: string;
  kind: string;
  /**
   * The resource's name.
   */
  name: string;
  /**
   * Its path in the app's repository.
   */
  path: string;
  /**
   * new: never applied. modified: changed since it was applied. applied: as it was applied. deleted: gone from the app, while its resource is still on the platform.
   */
  state: "new" | "modified" | "applied" | "deleted";
}
/**
 * The answer to a request to delete a project.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectDeleted".
 */
export interface AppProjectDeleted {
  id: string;
}
/**
 * A project, with its conversation and everything that App Builder wrote.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectDetail".
 */
export interface AppProjectDetail {
  chat: AppChat;
  /**
   * The design document, as markdown, or empty until App Builder writes it.
   */
  design: string;
  /**
   * The design document's path in the app's repository.
   */
  designPath: string;
  /**
   * Whether the page explains git and GitHub: the person hasn't made another app lately.
   */
  explainsGit: boolean;
  /**
   * Every file of the app's repository, by path.
   */
  files: AppFileItem[];
  folder: AppFolder;
  /**
   * The app's manifests, by path.
   */
  manifests: AppManifestItem[];
  project: AppProjectItem;
  /**
   * The active requirements, decisions and notes, oldest first.
   */
  records: AppRecordItem[];
  /**
   * The Secrets that the app needs, oldest first.
   */
  secrets: AppSecretItem[];
}
/**
 * A project, as the page lists it.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectItem".
 */
export interface AppProjectItem {
  createdAt: string;
  /**
   * What the app does, or empty until App Builder has learned it.
   */
  description: string;
  /**
   * The project's hashed id, by which the api and the page's url name it.
   */
  id: string;
  name: string;
  /**
   * When App Builder last changed something in the project.
   */
  updatedAt: string;
  /**
   * When the person last worked on it: the conversation's last message, or a later change.
   */
  workedOnAt: string;
}
/**
 * An active requirement of the app, decision about it, or note of App Builder's.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppRecordItem".
 */
export interface AppRecordItem {
  key: string;
  kind: "requirement" | "decision" | "note";
  /**
   * Why, or empty.
   */
  reason: string;
  text: string;
}
/**
 * A Secret that the app needs.
 *
 * Its value is never sent to the page.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppSecretItem".
 */
export interface AppSecretItem {
  /**
   * What it is for, and where the person finds it.
   */
  description: string;
  /**
   * Whether the person has a Secret of this name.
   */
  isSaved: boolean;
  name: string;
}
/**
 * The body of a request to create or rename a project.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectNameRequest".
 */
export interface AppProjectNameRequest {
  /**
   * The app's name.
   */
  name: string;
}
/**
 * The signed-in user's projects, the one that they worked on last first.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectPage".
 */
export interface AppProjectPage {
  objects: AppProjectRow[];
}
/**
 * A project, as a row of the list of the user's apps.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectRow".
 */
export interface AppProjectRow {
  /**
   * How many of them are on the platform as they are now.
   */
  appliedManifests: number;
  createdAt: string;
  /**
   * What the app does, or empty until App Builder has learned it.
   */
  description: string;
  /**
   * The project's hashed id, by which the api and the page's url name it.
   */
  id: string;
  /**
   * How many manifests the app has.
   */
  manifests: number;
  name: string;
  /**
   * designing: no manifests yet. new: none was ever applied. modified: something changed since the app was applied. applied: the platform has the app as it is now.
   */
  status: "designing" | "new" | "modified" | "applied";
  /**
   * When App Builder last changed something in the project.
   */
  updatedAt: string;
  /**
   * When the person last worked on it: the conversation's last message, or a later change.
   */
  workedOnAt: string;
}
/**
 * The body of a request to save a Secret's value.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppSecretRequest".
 */
export interface AppSecretRequest {
  name: string;
  /**
   * The value, which is saved encrypted.
   */
  secret: string;
}
