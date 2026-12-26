/**
 * The app storage api contract: generated from contract/app-storage.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

export interface SmarterAppStorage {
  [k: string]: unknown;
}
/**
 * The owner's login credentials for a database, for use with a client such as MySQL Workbench or DBeaver.
 *
 * They are returned only to the Database's owner. They are never provided to an LLM, and never logged.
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
 * The request body that approves a script.
 *
 * It contains the SQL that the owner reviewed, so that the approval can be rejected if the script has changed since.
 *
 * This interface was referenced by `SmarterAppStorage`'s JSON-Schema
 * via the `definition` "DatabaseScriptApproval".
 */
export interface DatabaseScriptApproval {
  sql: string;
}
/**
 * A numbered SQL script of a Database, which the owner reviews before approving it.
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
 * The SQL scripts of a Database, in execution order.
 *
 * This interface was referenced by `SmarterAppStorage`'s JSON-Schema
 * via the `definition` "DatabaseScripts".
 */
export interface DatabaseScripts {
  scripts: DatabaseScriptRow[];
}
