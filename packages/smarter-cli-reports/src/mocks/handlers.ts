/**
 * MSW request handlers for the Django api that this package calls. Stories and tests use them to answer its
 * requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { CliHistoryPage, CliUsageReport } from "../contract.gen";
import { CLI_REPORTS_URL } from "../lib/api";

import { makeHistoryPage, makeUsageReport } from "./fixtures";

/** The url of the usage report. */
export const USAGE_URL = `${CLI_REPORTS_URL}usage/`;

/** The url of the history. */
export const HISTORY_URL = `${CLI_REPORTS_URL}history/`;

/** The usage report api: the report, whatever the query. */
export function usageHandlers(report: CliUsageReport = makeUsageReport()) {
  return [http.get(USAGE_URL, () => HttpResponse.json(report))];
}

/** The usage report api refuses the query. */
export const usageErrorHandlers = [
  http.get(USAGE_URL, () => HttpResponse.json({ error: "start must not be after end." }, { status: 400 })),
];

/**
 * The history api: two pages, the second after the cursor "page-2"; only the failed commands for errorsOnly, and
 * none for changesOnly.
 */
export function historyHandlers(pages: CliHistoryPage[] = [makeHistoryPage(5, 0, "page-2"), makeHistoryPage(3, 5)]) {
  return [
    http.get(HISTORY_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = params.get("before") === "page-2" ? pages[1] : pages[0];
      if (params.get("changesOnly") === "true") return HttpResponse.json({ ...page, entries: [], nextCursor: null });
      if (params.get("errorsOnly") !== "true") return HttpResponse.json(page);
      const failed = page.entries.filter((entry) => entry.status >= 400);
      return HttpResponse.json({ ...page, entries: failed, nextCursor: null });
    }),
  ];
}

/** The history api fails. */
export const historyErrorHandlers = [
  http.get(HISTORY_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
];

/** Both apis, answered. */
export function handlers(report: CliUsageReport = makeUsageReport()) {
  return [...usageHandlers(report), ...historyHandlers()];
}
