/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them
 * to answer its requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { Proxy } from "../lib/Types";

import type { ProxyHistoryPage, ProxyUsageReport } from "../contract.gen";
import type { CustomDomainChoices } from "../components/CustomDomain/api";

import {
  ACTIONS_URL as BASE,
  API_URL,
  makeHistoryPage,
  makeObject,
  makeUsageReport,
  ownedObjects,
  sharedObjects,
} from "./fixtures";

/** The list api: the owned and shared objects. */
export function listHandlers(owned: Proxy[] = ownedObjects, shared: Proxy[] = sharedObjects) {
  return [
    http.post(`${API_URL}owned/`, () => HttpResponse.json({ objects: owned })),
    http.post(`${API_URL}shared/`, () => HttpResponse.json({ objects: shared })),
  ];
}

/** The clone, rename and delete apis, which succeed. */
export const actionHandlers = [
  http.post(`${BASE}clone/:id/:newName/`, ({ params }) =>
    HttpResponse.json(makeObject(99, { name: String(params.newName) })),
  ),
  http.post(`${BASE}rename/:id/:newName/`, ({ params }) =>
    HttpResponse.json(makeObject(1, { name: String(params.newName) })),
  ),
  http.post(`${BASE}delete/:id/`, ({ params }) => HttpResponse.json({ message: `${params.id} deleted.` })),
];

/** The list api fails. */
export const listErrorHandlers = [
  http.post(`${API_URL}:tab/`, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
];

/** The url of every Proxy's usage report. */
export const USAGE_URL = "/api/web/proxy/reports/usage/:proxyId/";

/** The usage report api: the report, whatever the query. */
export function usageHandlers(report: ProxyUsageReport = makeUsageReport()) {
  return [http.get(USAGE_URL, () => HttpResponse.json(report))];
}

/** The usage report api refuses the query. */
export const usageErrorHandlers = [
  http.get(USAGE_URL, () => HttpResponse.json({ error: "start must not be after end." }, { status: 400 })),
];

/** The url of every Proxy's custom domain api. */
export const CUSTOM_DOMAIN_URL = "/api/web/proxy/custom-domain/:proxyId/";

/** Two CustomDomains of the account, the second not verified yet. */
export const customDomainChoices: CustomDomainChoices = {
  canChange: true,
  customDomains: [
    { id: 7, name: "llm_example", domainName: "llm.example.com", verified: true },
    { id: 8, name: "beta_example", domainName: "beta.example.com", verified: false },
  ],
};

/** The custom domain api: the choices, and a POST that sets the domain. */
export function customDomainHandlers(choices: CustomDomainChoices = customDomainChoices) {
  return [
    http.get(CUSTOM_DOMAIN_URL, () => HttpResponse.json(choices)),
    http.post(CUSTOM_DOMAIN_URL, async ({ params, request }) => {
      const body = (await request.json()) as { customDomain: string | null };
      const choice = choices.customDomains.find((domain) => domain.name === body.customDomain);
      const customDomain = choice ? choice.id : null;
      return HttpResponse.json(makeObject(Number(params.proxyId), { customDomain }));
    }),
  ];
}

/** The url of every Proxy's history. */
export const HISTORY_URL = "/api/web/proxy/reports/history/:proxyId/";

/** The history api: two pages, the second after the cursor "page-2"; only the failed request for errorsOnly. */
export function historyHandlers(
  pages: ProxyHistoryPage[] = [makeHistoryPage(0, 3, "page-2"), makeHistoryPage(3, 2, null)],
) {
  return [
    http.get(HISTORY_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = params.get("before") === "page-2" ? pages[1] : pages[0];
      if (params.get("errorsOnly") !== "true") return HttpResponse.json(page);
      const failed = page.entries.filter((entry) => entry.status >= 400);
      return HttpResponse.json({ ...page, entries: failed, nextCursor: null });
    }),
  ];
}
