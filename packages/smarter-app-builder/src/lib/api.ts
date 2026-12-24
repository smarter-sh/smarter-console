/**
 * App Builder's api: smarter.apps.frontoffice.appbuilder.api.web in the Smarter backend. Its answers are the contract's
 * types (src/contract.gen.ts). Every endpoint is a POST, with the session's cookie and CSRF token, and finds the
 * signed-in user's own projects only: it answers 404 for anybody else's.
 */
import { fetchDjangoUrl, jsonAnswer, type SessionContext } from "@smarter/common";

import type {
  AppApplyResult,
  AppFileContent,
  AppGitRequest,
  AppGitResult,
  AppProjectDeleted,
  AppProjectDetail,
  AppProjectItem,
  AppProjectPage,
  AppSecretItem,
} from "../contract.gen";

/** The api's url, under which create/ and each project's <id>/ are. */
export const PROJECTS_API_URL = "/api/web/appbuilder/projects/";

/** The first key of the queries. */
export const PROJECTS_QUERY_KEY = "smarter-app-builder";

/** The longest name of a project: the backend's MAXIMUM_NAME_LENGTH. */
export const MAXIMUM_NAME_LENGTH = 100;

/** How often an open project is read again, so that what App Builder writes appears while it works. */
export const PROJECT_REFRESH_MILLISECONDS = 3000;

/** The url of a project, or of an action on it, e.g. "rename/". */
export function projectUrl(projectId: string, action = ""): string {
  return `${PROJECTS_API_URL}${encodeURIComponent(projectId)}/${action}`;
}

/** POSTs to the api, and returns its JSON. Throws an Error with the server's message if the request fails. */
async function post<T>(sessionContext: SessionContext, url: string, body: object, signal?: AbortSignal): Promise<T> {
  const response = await fetchDjangoUrl(sessionContext, url, JSON.stringify(body), signal);
  const answer = await jsonAnswer<T>(response);
  return answer;
}

/** The signed-in user's projects, the one that they worked on last first. */
export function fetchProjects(sessionContext: SessionContext, signal?: AbortSignal): Promise<AppProjectPage> {
  return post(sessionContext, PROJECTS_API_URL, {}, signal);
}

/** A project, with what its chat needs, its design document, and its requirements and decisions. */
export function fetchProject(
  sessionContext: SessionContext,
  projectId: string,
  signal?: AbortSignal,
): Promise<AppProjectDetail> {
  return post(sessionContext, projectUrl(projectId), {}, signal);
}

/** Creates a project, which App Builder names once it knows what the app is for. */
export function createProject(sessionContext: SessionContext): Promise<AppProjectItem> {
  return post(sessionContext, `${PROJECTS_API_URL}create/`, {});
}

/** Renames a project. */
export function renameProject(
  sessionContext: SessionContext,
  projectId: string,
  name: string,
): Promise<AppProjectItem> {
  return post(sessionContext, projectUrl(projectId, "rename/"), { name });
}

/** One of the app's files, with its text. */
export function fetchFile(
  sessionContext: SessionContext,
  projectId: string,
  path: string,
  signal?: AbortSignal,
): Promise<AppFileContent> {
  return post(sessionContext, projectUrl(projectId, "file/"), { path }, signal);
}

/** Saves the value of a Secret that the app needs. */
export function saveSecret(
  sessionContext: SessionContext,
  projectId: string,
  name: string,
  secret: string,
): Promise<AppSecretItem> {
  return post(sessionContext, projectUrl(projectId, "secrets/save/"), { name, secret });
}

/** Applies some of the app's manifests to the platform, and says what became of each one. */
export function applyManifests(
  sessionContext: SessionContext,
  projectId: string,
  manifests: string[],
): Promise<AppApplyResult> {
  return post(sessionContext, projectUrl(projectId, "apply/"), { manifests });
}

/** Commits, pushes or pulls in the folder on the user's computer. It answers once git has finished there. */
export function runGit(
  sessionContext: SessionContext,
  projectId: string,
  request: AppGitRequest,
): Promise<AppGitResult> {
  return post(sessionContext, projectUrl(projectId, "git/"), request);
}

/** Deletes a project's conversation for good, and keeps the app. */
export function forgetSession(sessionContext: SessionContext, projectId: string): Promise<AppProjectItem> {
  return post(sessionContext, projectUrl(projectId, "forget/"), {});
}

/** Deletes a project, with its conversation and its documents. */
export function deleteProject(sessionContext: SessionContext, projectId: string): Promise<AppProjectDeleted> {
  return post(sessionContext, projectUrl(projectId, "delete/"), {});
}
