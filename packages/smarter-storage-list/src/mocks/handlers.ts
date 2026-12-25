/** MSW request handlers for the Django apis that this package calls, for its stories and tests. */
import { http, HttpResponse } from "msw";

import { DATABASES_API_URL } from "../lib/api";
import type { StoredData } from "../lib/Types";
import {
  DATABASES_LIST_URL,
  FILE_STORES_LIST_URL,
  login,
  ownedDatabases,
  ownedFileStores,
  scripts,
  sharedDatabases,
  sharedFileStores,
} from "./fixtures";

/** A list api: the owned and the shared objects. */
function list(url: string, owned: StoredData[], shared: StoredData[]) {
  return [
    http.post(`${url}owned/`, () => HttpResponse.json({ objects: owned })),
    http.post(`${url}shared/`, () => HttpResponse.json({ objects: shared })),
  ];
}

export const databaseHandlers = (owned = ownedDatabases, shared = sharedDatabases) =>
  list(DATABASES_LIST_URL, owned, shared);

export const fileStoreHandlers = (owned = ownedFileStores, shared = sharedFileStores) =>
  list(FILE_STORES_LIST_URL, owned, shared);

/** What only a Database's owner may do. */
export const ownerHandlers = [
  http.post(`${DATABASES_API_URL}login/:id/`, () => HttpResponse.json(login)),
  http.post(`${DATABASES_API_URL}backup/:id/`, () => HttpResponse.json({ message: "sent" })),
  http.post(`${DATABASES_API_URL}scripts/:id/`, () => HttpResponse.json({ scripts })),
  http.post(`${DATABASES_API_URL}scripts/:id/approve/:number/`, () =>
    HttpResponse.json({ ...scripts[1], status: "approved" }),
  ),
];
