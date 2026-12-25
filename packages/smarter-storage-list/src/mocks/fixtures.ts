/**
 * Example data for this package's stories and tests: what the Django apis return. See
 * smarter.apps.backoffice.storage.serializers and smarter.apps.backoffice.storage.contract.
 */
import type { SessionContext, UserProfile } from "@smarter/common";

import type { DatabaseLogin, DatabaseScriptRow } from "../contract.gen";
import type { Database, FileStore } from "../lib/Types";

export const DATABASES_LIST_URL = "/api/web/storage/databases/listview/";
export const FILE_STORES_LIST_URL = "/api/web/storage/file-stores/listview/";

export const databaseSession: SessionContext = {
  ApiUrl: DATABASES_LIST_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/storage-list",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

export const fileStoreSession: SessionContext = { ...databaseSession, ApiUrl: FILE_STORES_LIST_URL };

const USER_PROFILE: UserProfile = {
  user: { username: "ada", email: "ada@example.com" },
  account: { accountNumber: "3141-5926-5359" },
};

const MEGABYTE = 1024 * 1024;

export function makeFileStore(id: number, overrides: Partial<FileStore> = {}): FileStore {
  return {
    id,
    hashedId: `hashed${id}`,
    createdAt: "2026-06-01T12:00:00Z",
    updatedAt: "2026-06-15T12:00:00Z",
    name: `clinic_documents_${id}`,
    description: "The visit summaries that the clinic's assistant writes.",
    version: "1.0.0",
    tags: ["clinic"],
    annotations: {},
    userProfile: USER_PROFILE,
    manifestUrl: `/storage/file-stores/hashed${id}/`,
    detailUrl: `/api/web/console/resource/FileStore/filestore-r${id}/`,
    canDelete: true,
    status: "ready",
    statusReason: "",
    limitBytes: 500 * MEGABYTE,
    sizeBytes: 125 * MEGABYTE,
    percentUsed: 25,
    isFull: false,
    measuredAt: "2026-06-15T12:00:00Z",
    lastUsedAt: "2026-06-15T12:00:00Z",
    lifecycle: "unused",
    unusedDays: 180,
    deletesOn: "2026-12-12",
    ...overrides,
  };
}

export function makeDatabase(id: number, overrides: Partial<Database> = {}): Database {
  return {
    ...makeFileStore(id),
    name: `clinic_appointments_${id}`,
    description: "The appointments that the clinic's assistant books.",
    manifestUrl: `/storage/databases/hashed${id}/`,
    detailUrl: `/api/web/console/resource/Database/database-r${id}/`,
    databaseName: `app_clinic_${id}`,
    connectionName: `clinic_appointments_${id}`,
    ownerPasswordSecret: `clinic_appointments_${id}_owner`,
    ownerUsername: `app_clinic_${id}_owner`,
    ...overrides,
  };
}

export const ownedDatabases: Database[] = [
  makeDatabase(1),
  makeDatabase(2, {
    sizeBytes: 450 * MEGABYTE,
    percentUsed: 90,
    lifecycle: "forever",
    unusedDays: null,
    deletesOn: null,
  }),
  makeDatabase(3, { sizeBytes: 500 * MEGABYTE, percentUsed: 100, isFull: true, canDelete: false }),
  makeDatabase(4, { status: "pending", sizeBytes: 0, percentUsed: 0, databaseName: null, connectionName: "" }),
];

export const sharedDatabases: Database[] = [makeDatabase(9, { name: "shared_database", canDelete: false })];

export const ownedFileStores: FileStore[] = [
  makeFileStore(1),
  makeFileStore(2, { status: "failed", statusReason: "The storage service didn't answer." }),
  makeFileStore(3, { status: "deleted", statusReason: "Its data was deleted.", sizeBytes: 0, percentUsed: 0 }),
];

export const sharedFileStores: FileStore[] = [makeFileStore(9, { name: "shared_file_store", canDelete: false })];

export const login: DatabaseLogin = {
  hostname: "mariadb.example.com",
  port: 3306,
  database: "app_clinic_1",
  username: "app_clinic_1_owner",
  password: "example-password",
};

export function makeScript(number: number, overrides: Partial<DatabaseScriptRow> = {}): DatabaseScriptRow {
  return {
    number,
    name: "create_appointments",
    fileName: `00${number}-create_appointments.sql`,
    sql: "CREATE TABLE appointments (\n  id INT PRIMARY KEY,\n  patient VARCHAR(100) NOT NULL\n);\n",
    status: "done",
    error: "",
    approvedAt: "2026-06-01T12:00:00Z",
    finishedAt: "2026-06-01T12:01:00Z",
    ...overrides,
  };
}

/** A script that ran, and one that waits for its owner. */
export const scripts: DatabaseScriptRow[] = [
  makeScript(1),
  makeScript(2, {
    name: "add_notes",
    fileName: "002-add_notes.sql",
    sql: "ALTER TABLE appointments ADD COLUMN notes TEXT;\n",
    status: "proposed",
    approvedAt: null,
    finishedAt: null,
  }),
];
