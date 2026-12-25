/**
 * The objects of the two lists, as the list apis return them. See smarter.apps.backoffice.storage.serializers in the
 * Smarter backend.
 */
import type { Annotations, DetailViewBaseProps, SessionContext, Tags, UserProfile } from "@smarter/common";

/** What a Database and a FileStore have in common: a limit, a lifecycle, and what was last measured. */
export interface StoredData {
  id: number;
  hashedId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  userProfile: UserProfile;
  description: string;
  version: string;
  tags: Tags;
  annotations: Annotations;
  manifestUrl: string;
  detailUrl: string | null;
  /** False if other resources use it, or you may not delete it. */
  canDelete: boolean;
  status: "pending" | "ready" | "failed" | "deleted";
  /** Why it can't be used, if it can't. */
  statusReason: string;
  limitBytes: number;
  sizeBytes: number;
  percentUsed: number;
  /** Whether it takes no more data. */
  isFull: boolean;
  measuredAt: string | null;
  lastUsedAt: string | null;
  /** When the data is deleted: after a time without use, on a date, or never. */
  lifecycle: "unused" | "date" | "forever";
  unusedDays: number | null;
  /** The day on which the data is deleted, as things stand, e.g. 2027-06-30, or null for never. */
  deletesOn: string | null;
}

/** An app's own database. */
export interface Database extends StoredData {
  /** Its name on the MariaDB server, or null until it exists. */
  databaseName: string | null;
  /** The SqlConnection that the app's SqlPlugins name. */
  connectionName: string;
  /** The Secret that holds its owner's password. */
  ownerPasswordSecret: string;
  ownerUsername: string;
}

/** An app's own files. */
export type FileStore = StoredData;

/** The props of a view of one object of a list. */
export type StoredDataViewProps<T extends StoredData> = DetailViewBaseProps<T, SessionContext>;
