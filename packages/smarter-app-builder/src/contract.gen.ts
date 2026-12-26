/**
 * The App Builder api contract: generated from contract/app-builder.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The status of a step in a plan.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "PlanStepStatus".
 */
export type PlanStepStatus = "planned" | "running" | "succeeded" | "failed" | "cancelled";

/**
 * The requests and responses of the web console's App Builder page. Generated from smarter.apps.frontoffice.appbuilder.api.web.contract; do not edit.
 */
export interface SmarterAppBuilderApiContract {
  [k: string]: unknown;
}
/**
 * The outcome of applying a single manifest.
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
 * The request body for applying a selection of the app's manifests.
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
 * The response to a request to apply manifests.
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
 * The architecture of an app: its resources, and the infrastructure that they run on.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppArchitecture".
 */
export interface AppArchitecture {
  tree: AppArchitectureNode;
}
/**
 * The app, and beneath it its resources.
 */
export interface AppArchitectureNode {
  /**
   * What it uses.
   */
  children: AppArchitectureNode1[];
  /**
   * The api of its detail, or null.
   */
  detailUrl: string | null;
  /**
   * The kind's icon, a Keen Icons name without its ki- prefix.
   */
  icon: string;
  /**
   * The SAM kind, or App, Extension, or what Smarter makes, e.g. DNS record.
   */
  kind: string;
  /**
   * How much it may hold, or null.
   */
  limitBytes: number | null;
  /**
   * Its name, or null if it has none, or the person may not read it.
   */
  name: string | null;
  /**
   * Who owns it, or null.
   */
  owner: string | null;
  /**
   * Whether the person may read it.
   */
  readable: boolean;
  /**
   * Its record locator, or null before it is applied.
   */
  recordLocator: string | null;
  /**
   * What the platform has of it, or null for a resource that isn't the app's own.
   */
  status:
    ("planned" | "modified" | "applied" | "leftover" | "missing" | "pending" | "ready" | "failed" | "deleted") | null;
  /**
   * Its page in the web console, or null.
   */
  url: string | null;
  /**
   * How much the storage held when last measured, or null.
   */
  usedBytes: number | null;
}
/**
 * A resource of the app, or an item of infrastructure that Smarter creates for one, with its dependencies.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppArchitectureNode".
 */
export interface AppArchitectureNode1 {
  /**
   * What it uses.
   */
  children: AppArchitectureNode1[];
  /**
   * The api of its detail, or null.
   */
  detailUrl: string | null;
  /**
   * The kind's icon, a Keen Icons name without its ki- prefix.
   */
  icon: string;
  /**
   * The SAM kind, or App, Extension, or what Smarter makes, e.g. DNS record.
   */
  kind: string;
  /**
   * How much it may hold, or null.
   */
  limitBytes: number | null;
  /**
   * Its name, or null if it has none, or the person may not read it.
   */
  name: string | null;
  /**
   * Who owns it, or null.
   */
  owner: string | null;
  /**
   * Whether the person may read it.
   */
  readable: boolean;
  /**
   * Its record locator, or null before it is applied.
   */
  recordLocator: string | null;
  /**
   * What the platform has of it, or null for a resource that isn't the app's own.
   */
  status:
    ("planned" | "modified" | "applied" | "leftover" | "missing" | "pending" | "ready" | "failed" | "deleted") | null;
  /**
   * Its page in the web console, or null.
   */
  url: string | null;
  /**
   * How much the storage held when last measured, or null.
   */
  usedBytes: number | null;
}
/**
 * The configuration that Smarter Chat requires to resume the project's conversation.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppChat".
 */
export interface AppChat {
  /**
   * The path of the chat api of App Builder's LLMClient.
   */
  apiUrl: string;
  /**
   * Changes when App Builder wrote in the conversation by itself, e.g. to report what its team did, or one of its team went to work. The page then reads the conversation again.
   */
  historyKey: number;
  /**
   * Whether App Builder writes in the conversation by itself now.
   */
  isReporting: boolean;
  llm: AppLlm;
  /**
   * The key of the project's own chat session.
   */
  sessionKey: string;
}
/**
 * The LLM that powers App Builder's chat, which is configured once for the whole platform.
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
 * The status of the archive with which a user exports an app from Smarter.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppDeboard".
 */
export interface AppDeboard {
  /**
   * The Databases whose data is in the file, e.g. Database clinic.
   */
  databases: string[];
  /**
   * What the repository and the platform disagree on.
   */
  differences: AppDifference[];
  fileName: string;
  /**
   * The FileStores whose files are in the file.
   */
  fileStores: string[];
  /**
   * Whether the file can be downloaded: its link works for an hour.
   */
  hasLink: boolean;
  /**
   * Whether the person downloaded it, so that they may remove the app.
   */
  isDownloaded: boolean;
  /**
   * The Databases and FileStores that hold no data.
   */
  leftOut: string[];
  /**
   * When the copy was begun. What was saved since isn't in the file.
   */
  madeAt: string | null;
  /**
   * Why it failed, if the person can put it right, or empty.
   */
  problem: string;
  sizeBytes: number;
  status: "none" | "waiting" | "running" | "ready" | "failed";
  /**
   * What the worker is doing, or empty.
   */
  step: "" | "comparing" | "databases" | "files" | "saving";
}
/**
 * A difference between a manifest and its resource.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppDifference".
 */
export interface AppDifference {
  /**
   * The manifest's fields that the platform has another value of, never the values.
   */
  fields: string[];
  kind: string;
  name: string;
  /**
   * The manifest's path in the app's repository.
   */
  path: string;
  state: "new" | "modified" | "deleted" | "missing" | "changed" | "unknown";
}
/**
 * The link for downloading the archive.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppDeboardDownload".
 */
export interface AppDeboardDownload {
  url: string;
}
/**
 * A notification that part of an App Builder project has changed.
 *
 * An event identifies what to reload through the API, which remains the authoritative source. It contains only
 * identifiers and statuses, and never private content such as names, paths, messages or error text.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppEvent".
 */
export interface AppEvent {
  /**
   * What they do with it, or null.
   */
  activity: ("reading" | "researching" | "writing" | "designing" | "checking" | "working") | null;
  /**
   * The id of the file or the manifest, for one that changed by itself, or null.
   */
  fileId: number | null;
  /**
   * The part of the app that changed.
   */
  kind:
    | "app"
    | "files"
    | "manifest"
    | "records"
    | "secrets"
    | "folder"
    | "team"
    | "activity"
    | "chat"
    | "deboard"
    | "architecture";
  /**
   * Who of the team uses a tool, e.g. writer, or null.
   */
  member: string | null;
  /**
   * What happened to it.
   */
  status: "changed" | "started" | "succeeded" | "failed";
}
/**
 * A file in the app's repository, including its contents.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileContent".
 */
export interface AppFileContent {
  content: string;
  path: string;
}
/**
 * A file in the app's repository, as it appears in the page's file tree.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileItem".
 */
export interface AppFileItem {
  /**
   * Its id, which an AppEvent names.
   */
  id: number;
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
 * The request body for reading one of the app's files.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileRequest".
 */
export interface AppFileRequest {
  path: string;
}
/**
 * The state of the folder on the user's computer that is connected to the project.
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
 * A file in the connected folder that has uncommitted changes.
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
 * The request body for running a git command in the connected folder.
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
 * The outcome of a git command.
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
 * A manifest of the app, with its status relative to the resource on the platform.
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
  /**
   * Its file's id, which an AppEvent names.
   */
  id: number;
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
 * The response to a request to delete a project.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectDeleted".
 */
export interface AppProjectDeleted {
  id: string;
}
/**
 * A project in full, with its conversation, its files and everything that App Builder has recorded.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectDetail".
 */
export interface AppProjectDetail {
  /**
   * The path of the picture that the page shows as the live architecture.
   */
  architecturePath: string;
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
  /**
   * The team's last run, or null if there was none.
   */
  team: AppTeamRun | null;
}
/**
 * A project, as it appears in the App Builder page.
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
 * An active requirement, decision or note recorded in the project.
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
 * A Secret that the app requires.
 *
 * The value of the Secret is never included.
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
 * The most recent run of App Builder's team, which works in the background.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppTeamRun".
 */
export interface AppTeamRun {
  completedAt: string | null;
  /**
   * Why it failed, or empty.
   */
  error: string;
  id: number;
  /**
   * What it asks the person, while its status is waiting, or empty.
   */
  question: string;
  startedAt: string | null;
  status: "pending" | "running" | "waiting" | "succeeded" | "failed" | "cancelled" | "max_iterations_exceeded";
  /**
   * Its plan, which is empty until the planner has written it.
   */
  steps: AppTeamStep[];
}
/**
 * A step in the team's plan.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppTeamStep".
 */
export interface AppTeamStep {
  /**
   * The step's own name in the plan.
   */
  key: string;
  /**
   * Who does it, e.g. writer.
   */
  member: string;
  /**
   * How long it took, or null until it has finished.
   */
  seconds: number | null;
  status: PlanStepStatus;
  /**
   * What it does, in a few words.
   */
  title: string;
}
/**
 * The request body for creating or renaming a project.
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
 * The authenticated user's projects, ordered by most recent activity.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectPage".
 */
export interface AppProjectPage {
  objects: AppProjectRow[];
}
/**
 * A project, as a row in the list of the user's apps.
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
 * The outcome of removing an app's resources from the platform.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppRemovalResult".
 */
export interface AppRemovalResult {
  results: AppRemovedItem[];
}
/**
 * The outcome of deleting a resource.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppRemovedItem".
 */
export interface AppRemovedItem {
  kind: string;
  /**
   * Why it was kept, or empty.
   */
  message: string;
  name: string;
  path: string;
  status: "deleted" | "kept";
}
/**
 * The request body for saving the value of a Secret.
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
