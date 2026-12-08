/** MSW request handlers for the passthrough api. See storybook/preview.ts and test/server.ts in the workspace. */
import { http, HttpResponse } from "msw";

import { API_URL, PROXIES_API_URL, completion, proxies, proxyError } from "./fixtures";

/** The list api's page: its objects, and pagination, which the page doesn't read. */
export const proxiesHandlers = [http.get(PROXIES_API_URL, () => HttpResponse.json({ objects: proxies }))];

/** A request through any Proxy succeeds. */
export const passthroughHandlers = [
  ...proxiesHandlers,
  http.all(`${API_URL}:proxy/*`, () => HttpResponse.json(completion)),
];

/** The Proxy refuses the request. */
export const passthroughErrorHandlers = [
  ...proxiesHandlers,
  http.all(`${API_URL}:proxy/*`, () => HttpResponse.json(proxyError, { status: 403 })),
];
