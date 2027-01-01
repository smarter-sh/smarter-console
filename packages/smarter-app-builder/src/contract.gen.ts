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
 * The outcome of one manifest that the user asked Smarter to apply: applied, skipped or failed, and why.
 *
 * The response to a request to apply manifests contains one ``AppApplyItem`` for each manifest. The page shows them as
 * a list, so that the user knows which of the app's resources are on the platform.
 *
 * **Fields**
 *
 * - ``path``, ``kind`` and ``name``: the manifest's path in the project, and the kind and name of its resource.
 * - ``status``: ``applied``, ``skipped`` or ``failed``. A manifest is also ``skipped`` if another one that was
 *   selected with it would replace a resource that the app didn't create. ``message`` is then empty, and the message
 *   of the other manifest explains the conflict.
 * - ``message``: why the manifest was skipped or failed.
 * - ``url``: the workbench page on which the user can try the resource, if it is an LLMClient. It is empty for every
 *   other kind.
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
 * The body of a request to apply manifests: the paths of those that the user selected.
 *
 * Applying a manifest creates or updates its resource on the platform, as the project's owner. The order of the paths
 * doesn't matter, because Smarter applies the manifests in the order of their dependencies. A path that the project no
 * longer has is ignored.
 *
 * If any of the manifests would replace a resource that the app didn't create, Smarter applies none of them. The
 * response is an ``AppApplyResult``.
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
 * The response to a request to apply manifests, with the outcome of each manifest.
 *
 * The status of the response is ``200`` even if manifests failed, so a client must check the ``status`` of each item
 * in ``results``. The items are in the order in which Smarter applied the manifests. ``results`` is empty if the
 * project has none of the requested manifests.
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
 * The live architecture of an app, which the web console displays in place of the diagram in the repository.
 *
 * ``tree`` is a node for the app itself. Its children are the resources that no other resource of the app uses, and
 * the resources whose manifests were deleted but that are still on the platform. It has no children while the app has
 * no manifests.
 *
 * The statuses are those at the time of the request. An ``AppEvent`` of the kind ``architecture`` tells the page to
 * request the tree again.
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
 * One card of the live architecture: a resource, or a piece of infrastructure, with those that it uses beneath it.
 *
 * The tree contains the resources that the app declares, the resources of others that they use, such as a Provider,
 * and the infrastructure that Smarter creates for them, such as an LLMClient's DNS record or a Database's storage.
 *
 * **Fields**
 *
 * - ``kind`` and ``icon``: the SAM kind of a resource. The root is ``App``, and infrastructure has a descriptive kind,
 *   such as ``DNS record``.
 * - ``name``: null for infrastructure that doesn't exist yet, and for a resource that the user may not read.
 *   ``readable`` is false in the second case.
 * - ``status``: for a resource of the app, ``planned``, ``modified``, ``applied``, ``missing``, or ``leftover`` if its
 *   manifest was deleted and the resource remains. For infrastructure, ``planned``, ``pending``, ``ready``, ``failed``
 *   or ``deleted``. It is null for the app itself, and for a resource that the app only uses, unless that resource is
 *   ``missing``.
 * - ``owner``, ``record_locator``, ``url`` and ``detail_url``: who owns the resource, and where to find it. They are
 *   null for infrastructure, and for a resource that doesn't exist yet.
 * - ``used_bytes`` and ``limit_bytes``: the size and the limit of a Database's or a FileStore's storage. They are null
 *   for every other node, and until the storage is ready.
 * - ``children``: what the resource uses. A resource that several others use appears beneath each of them.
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
 * What the page's chat needs in order to continue the project's conversation.
 *
 * Each project has one conversation, which is a chat session of App Builder's LLMClient. The page sends the user's
 * prompts to ``api_url`` with ``session_key``, as it would for any other LLMClient. ``AppProjectDetail`` contains the
 * ``AppChat``.
 *
 * App Builder also writes without a prompt from the user, for example when its team has finished. ``history_key`` and
 * ``is_reporting`` let the page notice this.
 *
 * **Fields**
 *
 * - ``api_url``: the path of the chat API of App Builder's LLMClient.
 * - ``session_key``: the key of the project's chat session. It changes if the user deletes the conversation.
 * - ``llm``: the provider and the model that answer.
 * - ``history_key``: a number that changes when App Builder or its team has added to the conversation without a prompt
 *   from the user. If it differs from the previous one, the page reads the conversation again.
 * - ``is_reporting``: whether App Builder is writing such a message now.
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
 * The LLM that answers in App Builder's chat, and whom to contact about it.
 *
 * The platform's operator chooses one provider and one model for App Builder, and every user of the platform gets the
 * same. The page shows them, so that the user knows which LLM reads the conversation. ``AppChat`` contains the
 * ``AppLlm``.
 *
 * **Fields**
 *
 * - ``provider`` and ``model``: the name of the Provider, such as ``openai``, and of its model.
 * - ``provider_owner``: the username of the owner of the Provider that answers this user, or empty if the user has no
 *   active Provider of this name.
 * - ``manifest_url``: the page on which the provider and the model can be changed. It is empty for a user who may not
 *   change them, and the contact fields then tell the user whom to ask.
 * - ``contact_name``, ``contact_email`` and ``contact_url``: the platform's technical contact. ``contact_url`` is
 *   empty if the platform has no contact page.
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
 * The state of the archive with which a user takes their app out of Smarter.
 *
 * The archive is a zip file that contains the app's repository, a dump of each Database, and the files of each
 * FileStore. A worker builds it in the background, and the page requests the ``AppDeboard`` to show the progress. The
 * user must have downloaded an archive before they can remove the app from the platform.
 *
 * **Fields**
 *
 * - ``status``: ``none`` if the user has not requested an archive, or it has expired. Then ``waiting``, ``running``,
 *   and ``ready`` or ``failed``.
 * - ``step``: what the worker is doing: ``comparing``, ``databases``, ``files`` or ``saving``. It is empty before and
 *   after.
 * - ``problem``: why the archive failed, if the user can correct the cause. It is empty for any other failure.
 * - ``made_at``: when the copy began. The archive lacks whatever was saved later.
 * - ``has_link``: whether the archive can be downloaded. The link expires an hour after the archive is ready, and the
 *   user then prepares a new one.
 * - ``is_downloaded``: whether the user has downloaded it.
 * - ``differences``: where the manifests and the resources on the platform don't match.
 * - ``databases``, ``file_stores`` and ``left_out``: the Databases and FileStores whose data is in the archive, and
 *   those that hold no data. Each name includes the kind, such as ``Database clinic``.
 *
 * The link itself is not included, because it gives access to all of the app's data. See ``AppDeboardDownload``.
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
 * One manifest that doesn't match its resource on the platform, and in what way.
 *
 * Smarter compares every manifest of the app with the platform when it builds the archive with which a user takes the
 * app elsewhere. The archive contains the manifests and not the resources, so each difference is something that the
 * user would lose or be surprised by. The README of the archive lists the differences, and so does the page, from the
 * ``differences`` of an ``AppDeboard``.
 *
 * **Fields**
 *
 * - ``state``: ``new`` if the manifest was never applied, ``modified`` if it changed since, and ``deleted`` if it is
 *   gone while its resource still exists. ``missing`` if the resource no longer exists under this name, ``changed`` if
 *   the resource was changed on the platform, and ``unknown`` if Smarter could not compare the two.
 * - ``path``, ``kind`` and ``name``: the manifest's path in the project, and the kind and name of its resource.
 * - ``fields``: for ``changed``, the paths of the fields whose values differ, such as
 *   ``spec.config.prompt.appWelcomeMessage``. The values are never included. The list is empty for every other state.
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
 * The link from which the user downloads the archive of their app.
 *
 * The API returns an ``AppDeboardDownload`` when the user clicks Download, and records that they have the archive,
 * after which they may remove the app. If the archive is not ready, or its link has expired, the response is ``409``.
 *
 * ``url`` needs no authentication, and gives access to all of the app's data. Treat it as a password: don't log or
 * share it. It expires an hour after the archive was finished.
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
 * The text of one file of the app's repository, as the project has it now.
 *
 * ``path`` repeats the path of the request. ``content`` is the whole text of the file. If a folder on the user's
 * computer is connected to the project, the folder may contain a more recent version that has not been synchronized
 * yet.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileContent".
 */
export interface AppFileContent {
  content: string;
  path: string;
}
/**
 * A file of the app's repository, as an entry in the page's file tree.
 *
 * An ``AppFileItem`` contains the path but not the text, because the list includes every file of the project. The page
 * requests the text when the user opens the file, and receives an ``AppFileContent``.
 *
 * **Fields**
 *
 * - ``id``: the file's id, which is the ``file_id`` of an ``AppEvent`` about the file.
 * - ``path``: the path from the root of the repository. The page builds the folders of the tree from the paths.
 * - ``state``: for a manifest, how it compares with its resource on the platform, with the values of
 *   ``AppManifestItem``. It is null for any other file. A deleted manifest remains in the list while its resource is
 *   still on the platform.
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
 * The body of a request to read one file of the app's repository.
 *
 * ``path`` is the path of an ``AppFileItem``, such as ``docs/Design.md``. The response is an ``AppFileContent``, or
 * ``404`` if the project has no such file or the file was deleted.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppFileRequest".
 */
export interface AppFileRequest {
  path: string;
}
/**
 * The folder on the user's computer that is connected to the project, and the state of its git repository.
 *
 * The user connects a folder by running ``smarter app connect`` on their computer. While the command runs, Smarter
 * keeps the folder and the project synchronized. The page shows the commands that the user must run, and the state of
 * the folder once it is connected.
 *
 * **Fields**
 *
 * - ``is_connected``: whether the command is running now. While it is false, ``computer``, ``branch``, ``changes`` and
 *   ``conflicts`` are empty, and ``ahead`` and ``behind`` are 0.
 * - ``name``: the name of the folder that was connected last. It remains after the folder is disconnected.
 * - ``connect_command``, ``configure_command`` and ``check_command``: the commands that connect a folder, save an API
 *   key on the computer, and show whose key was saved. The user replaces the placeholder in ``configure_command`` with
 *   a key.
 * - ``branch``, ``has_remote`` and ``has_commits``: the current branch, whether the repository has a remote, and
 *   whether it has any commits.
 * - ``ahead`` and ``behind``: the number of commits to push, and to pull.
 * - ``changes``: the files that differ from the last commit.
 * - ``conflicts``: the paths of files that changed both in the folder and in the project. Smarter changes neither
 *   version until the user has told App Builder which one to keep.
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
 * A file in the connected folder that differs from the last commit.
 *
 * The page lists the changes, so that the user sees what a commit will contain: Commit always includes all of them.
 * ``path`` is the file's path in the folder. ``code`` is the status that ``git status`` reports for the file, for
 * example ``M`` for a modified file, ``D`` for a deleted one, or ``??`` for one that git doesn't track yet.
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
 * The body of a request to commit, push or pull in the connected folder.
 *
 * The Smarter CLI runs git on the user's computer, so the response is ``409`` while no folder is connected. The
 * request counts as the user's approval of the command. A rule on the user's computer that denies the command still
 * prevents it.
 *
 * **Fields**
 *
 * - ``command``: ``commit``, which includes every change in the folder, ``push``, or ``pull``, which only
 *   fast-forwards: it fails if the local and the remote branch have diverged.
 * - ``message``: what the commit is about. It is required for ``commit``, and ignored for the other commands.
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
 * The outcome of a git command that the user started from the page.
 *
 * The status of the response is ``200`` even if git failed, so a client must check ``succeeded``.
 *
 * **Fields**
 *
 * - ``succeeded``: whether the whole command succeeded.
 * - ``message``: why it did not, in the user's language, for example that nothing has changed since the last commit.
 *   It is empty if the command succeeded.
 * - ``output``: what git printed. It is empty if Smarter found the problem before it ran git.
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
 * A manifest of the app, with its text, and whether the platform has the resource as the manifest describes it.
 *
 * A manifest is a YAML file that declares one resource, such as an LLMClient. Writing the manifest changes nothing on
 * the platform until the user applies it, so the two can differ. ``state`` says whether they do.
 *
 * **Fields**
 *
 * - ``id``: the id of the manifest's file, which is the ``file_id`` of an ``AppEvent`` about the manifest.
 * - ``kind`` and ``name``: the SAM kind and the name of the resource, which together identify it on the platform.
 * - ``state``: ``new``, ``modified``, ``applied`` or ``deleted``. A ``deleted`` manifest is listed only while its
 *   resource is still on the platform.
 * - ``error``: the reason that the last attempt to apply the manifest failed. It is empty if the attempt succeeded, or
 *   if the manifest has changed since.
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
 * Confirmation that a project was deleted, together with its files and its conversation.
 *
 * ``id`` is the hashed id that the project had, with which the page removes it from its list. The resources that the
 * app created on the platform still exist: the user removes the app first if they want those deleted too.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectDeleted".
 */
export interface AppProjectDeleted {
  id: string;
}
/**
 * Everything that the page of one project displays when it opens, except the architecture.
 *
 * The page requests an ``AppProjectDetail`` when the user opens a project, and again after an ``AppEvent`` reports a
 * change. The first request for a new project also creates the chat session. The live architecture has an endpoint of
 * its own, which returns an ``AppArchitecture``.
 *
 * **Fields**
 *
 * - ``project`` and ``chat``: the project, and what the chat needs to continue the conversation.
 * - ``design_path`` and ``design``: the path and the text of the design document. ``design`` is empty until App
 *   Builder writes the document, although the repository already contains a placeholder from the template.
 * - ``records``: the requirements, decisions and notes that still apply.
 * - ``files`` and ``manifests``: every file of the repository without its text, and the manifests with theirs.
 * - ``architecture_path``: the path of the diagram in the repository. The page displays the live architecture in its
 *   place.
 * - ``secrets``: the Secrets that the app needs, without their values.
 * - ``folder``: the folder on the user's computer.
 * - ``team``: the last run of App Builder's team, or null if there was none.
 * - ``explains_git``: whether to introduce git and GitHub to the user. It is false if the user recently created
 *   another app.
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
 * A project as App Builder's page identifies it: its id, its name, what the app does, and when it last changed.
 *
 * The API returns an ``AppProjectItem`` when the user creates or renames a project, or deletes the project's
 * conversation. It is also the ``project`` field of an ``AppProjectDetail``. The list of projects uses
 * ``AppProjectRow``, which adds the status of the app.
 *
 * **Fields**
 *
 * - ``id``: the hashed id, which every URL of the project contains.
 * - ``description``: a sentence or two that App Builder writes once it knows what the app does. Until then it is
 *   empty.
 * - ``updated_at`` and ``worked_on_at``: ``updated_at`` is the time of the last change to the project itself.
 *   ``worked_on_at`` also takes the conversation into account: it is the time of the last message, if that is later.
 *   The response to a request that creates or renames a project leaves the conversation out of account.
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
 * A requirement, a decision or a note that App Builder recorded about the app, and that still applies.
 *
 * App Builder records what it learns during the conversation, so that it neither forgets a requirement nor asks about
 * it again. The page shows the records as part of an ``AppProjectDetail``. A record that App Builder has withdrawn is
 * not included.
 *
 * **Fields**
 *
 * - ``key``: a short code, such as ``3f2a91bc``, that identifies the record within its project.
 * - ``kind``: ``requirement`` for something that the app must do, ``decision`` for a choice about its design, or
 *   ``note`` for a conclusion that App Builder reached itself.
 * - ``text``: the requirement, decision or note, such as "It never gives medical advice."
 * - ``reason``: why, in the user's own terms, or empty if App Builder recorded no reason.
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
 * A Secret that the app requires, such as the password of a database, and whether the user has saved its value.
 *
 * App Builder requests a Secret by its name during the conversation, and the app's manifests refer to it by the same
 * name. The page shows a form for each Secret that is not saved yet. No response ever contains the value.
 *
 * **Fields**
 *
 * - ``name``: the name of the Secret, such as ``clinic_db_password``.
 * - ``description``: what the Secret is for, and where the user finds the value.
 * - ``is_saved``: whether the user has a Secret of this name. It is also true if they created the Secret elsewhere,
 *   before App Builder requested it.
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
 * The most recent run of App Builder's team, a group of LLMClients that build the app in the background.
 *
 * App Builder starts a run when the user agrees to have the team build all of the app, or a large change to it. The
 * run continues while the user talks with App Builder or closes the page. A project has at most one unfinished run at
 * a time.
 *
 * **Fields**
 *
 * - ``status``: ``pending`` until a worker begins, then ``running``. It is ``waiting`` while the team waits for the
 *   user's answer to ``question``. The other values are final: ``succeeded``, ``failed``, ``cancelled`` and
 *   ``max_iterations_exceeded``.
 * - ``steps``: the plan. It is empty until the planner has written it.
 * - ``question``: what the team needs to know from the user. The user answers in the chat, and App Builder passes the
 *   answer on.
 * - ``error``: why the run failed, or empty.
 * - ``started_at`` and ``completed_at``: null until the run has started or ended.
 *
 * A run that was cancelled or that failed leaves the files that the team had already written in the project.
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
 * One step in the plan of App Builder's team: a piece of work that one member of the team does.
 *
 * The planner divides the team's objective into steps. The page lists them in the order of the plan, as the ``steps``
 * of an ``AppTeamRun``, so that the user can follow the progress. The text that a member writes in a step is not
 * included.
 *
 * **Fields**
 *
 * - ``key``: identifies the step within its plan.
 * - ``member``: the member that does the step, such as ``writer`` or ``researcher``.
 * - ``status``: ``planned``, ``running``, ``succeeded``, ``failed`` or ``cancelled``.
 * - ``seconds``: how long the step took. It is null until the step has finished.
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
 * The body of a request to create or to rename a project.
 *
 * ``name`` is the app's name, of at most 100 characters. It may be empty when a project is created: the project then
 * gets a default name, and App Builder chooses a better one once it knows what the app does. A request to rename a
 * project requires a name.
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
 * The list of the signed-in user's projects, which the App Builder page displays first.
 *
 * ``objects`` contains every project that the user owns, in all of their accounts, and the one that they worked on
 * last comes first. It is empty if the user has none. Projects of other users are never included, not even for a
 * superuser.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppProjectPage".
 */
export interface AppProjectPage {
  objects: AppProjectRow[];
}
/**
 * A project as a row in the list of the user's apps, which shows how much of the app is on the platform.
 *
 * The list needs the status of every app at once, so the API derives it from the app's manifests and sends no
 * manifest. An ``AppProjectRow`` has every field of ``AppProjectItem``, and three more.
 *
 * **Fields**
 *
 * - ``manifests``: the number of manifests that the app has. Deleted manifests are not counted.
 * - ``applied_manifests``: how many of those are on the platform exactly as they are in the project.
 * - ``status``: ``designing`` if the app has no manifests yet, ``new`` if none was ever applied, ``applied`` if the
 *   platform has all of them as they are now, and otherwise ``modified``. An app is also ``modified`` if only some of
 *   its manifests were applied, or if a manifest was deleted while its resource is still on the platform.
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
 * The response to a request to remove an app from the platform, with the outcome of each resource.
 *
 * Removing an app deletes the resources that the app created, and keeps the project, its files and its conversation.
 * ``results`` contains an ``AppRemovedItem`` for each resource, and is empty if the app has none on the platform.
 *
 * The status of the response is ``200`` even if a resource was kept, so a client must check the ``status`` of each
 * item. If the user has not downloaded the app's current data, the response is ``409``, and nothing is deleted.
 *
 * This interface was referenced by `SmarterAppBuilderApiContract`'s JSON-Schema
 * via the `definition` "AppRemovalResult".
 */
export interface AppRemovalResult {
  results: AppRemovedItem[];
}
/**
 * The outcome of deleting one of an app's resources: whether Smarter deleted it or kept it, and why.
 *
 * When a user removes an app from Smarter, ``delete_resources()`` creates one ``AppRemovedItem`` for each resource
 * that the app created on the platform, such as an LLMClient, a Guardrail or a Database. The web console receives them
 * as the ``results`` of an ``AppRemovalResult``, in the response to the request that removed the app.
 *
 * A resource can be kept even though the request succeeded, because its broker refuses to delete a resource that
 * another resource still uses. For example, a second LLMClient may still use the clinic's Guardrail.
 *
 * **Fields**
 *
 * - ``path``: the path, within the app's project, of the manifest that describes the resource.
 * - ``kind`` and ``name``: the resource's SAM kind and name, which together identify it to the user.
 * - ``status``: ``deleted``, or ``kept`` if the broker refused. A kept resource still exists and still works, and the
 *   user can try to remove the app again.
 * - ``message``: the broker's reason for refusing. It is empty when ``status`` is ``deleted``.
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
 * The body of a request to save the value of a Secret that App Builder requested.
 *
 * Smarter encrypts the value, and saves it in a Secret that the user owns. If the user already has a Secret of this
 * name, the new value replaces the old one. The value is never logged, returned or sent to an LLM.
 *
 * **Fields**
 *
 * - ``name``: the name of an ``AppSecretItem``. The response is ``404`` for a Secret that App Builder didn't request.
 * - ``secret``: the value. Smarter removes whitespace around it, which is easily copied along with a key, and rejects
 *   a value that is only whitespace.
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
