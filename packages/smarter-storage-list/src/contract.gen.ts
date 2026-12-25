/**
 * The app storage api contract: generated from contract/app-storage.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

export interface SmarterAppStorage {
  [k: string]: unknown;
}
/**
 * The person's own login to their database, for a client such as MySQL Workbench or DBeaver.
 *
 * Only the Database's owner gets it. It is never given to an LLM, and never logged.
 *
 * This interface was referenced by `SmarterAppStorage`'s JSON-Schema
 * via the `definition` "DatabaseLogin".
 */
export interface DatabaseLogin {
  database: string;
  hostname: string;
  password: string;
  port: number;
  username: string;
}
/**
 * The body of an approval: the statements that the person read.
 *
 * This interface was referenced by `SmarterAppStorage`'s JSON-Schema
 * via the `definition` "DatabaseScriptApproval".
 */
export interface DatabaseScriptApproval {
  sql: string;
}
/**
 * One of a Database's numbered SQL scripts, which its owner reads before they approve it.
 *
 * This interface was referenced by `SmarterAppStorage`'s JSON-Schema
 * via the `definition` "DatabaseScriptRow".
 */
export interface DatabaseScriptRow {
  approvedAt?: string | null;
  /**
   * Why it failed, or empty.
   */
  error: string;
  /**
   * Its file's name in the app's repository.
   */
  fileName: string;
  finishedAt?: string | null;
  name: string;
  number: number;
  sql: string;
  status: "proposed" | "approved" | "running" | "done" | "failed";
}
/**
 * A Database's scripts, in the order in which they run.
 *
 * This interface was referenced by `SmarterAppStorage`'s JSON-Schema
 * via the `definition` "DatabaseScripts".
 */
export interface DatabaseScripts {
  scripts: DatabaseScriptRow[];
}
