/**
 * What only a Database's owner may do: smarter.apps.backoffice.storage.views.databases in the Smarter backend. Its answers
 * are the contract's types (src/contract.gen.ts). Every endpoint is a POST, with the session's cookie and CSRF token.
 *
 * Nothing here logs an answer: a login holds a password.
 */
import { fetchDjangoUrl, jsonAnswer, type SessionContext } from "@smarter/common";

import type { DatabaseLogin, DatabaseScriptApproval, DatabaseScriptRow, DatabaseScripts } from "../contract.gen";

/** The url under which the Databases' endpoints are. */
export const DATABASES_API_URL = "/api/web/storage/databases/";

/** The first key of the queries of a Database's scripts. */
export const SCRIPTS_QUERY_KEY = "smarter-database-scripts";

/** POSTs to one of the endpoints, and returns its answer. */
async function post<T>(sessionContext: SessionContext, path: string, body = "{}", signal?: AbortSignal): Promise<T> {
  const response = await fetchDjangoUrl(sessionContext, `${DATABASES_API_URL}${path}`, body, signal);
  return jsonAnswer<T>(response);
}

/** The owner's own login to a database. */
export function fetchLogin(sessionContext: SessionContext, databaseId: number): Promise<DatabaseLogin> {
  return post(sessionContext, `login/${databaseId}/`);
}

/** Has a worker make a backup, and email the owner a link to it. */
export function emailBackup(sessionContext: SessionContext, databaseId: number): Promise<{ message: string }> {
  return post(sessionContext, `backup/${databaseId}/`);
}

/** A database's SQL scripts, in the order in which they run. */
export function fetchScripts(
  sessionContext: SessionContext,
  databaseId: number,
  signal?: AbortSignal,
): Promise<DatabaseScripts> {
  return post(sessionContext, `scripts/${databaseId}/`, "{}", signal);
}

/**
 * Approves a script, which a worker then runs.
 *
 * It sends the statements that the person read. The backend refuses if the script was rewritten since.
 */
export function approveScript(
  sessionContext: SessionContext,
  databaseId: number,
  script: DatabaseScriptRow,
): Promise<DatabaseScriptRow> {
  const approval: DatabaseScriptApproval = { sql: script.sql };
  return post(sessionContext, `scripts/${databaseId}/approve/${script.number}/`, JSON.stringify(approval));
}
