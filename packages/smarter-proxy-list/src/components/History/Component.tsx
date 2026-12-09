/**
 * History React Component
 *
 * The History tab of a Proxy's detail: the requests that the Proxy forwarded, refused or could not forward, newest
 * first, as the user may see them: when, who, with which API key, the path, the status, the model, the tokens, the
 * cost and how long each took. It shows a page of them, and Load more fetches the next, with the cursor that the
 * backend returns (see ./api), so a history of many thousands of requests never loads at once. Errors only shows
 * the requests that failed.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - object (Proxy): The Proxy.
 *
 * Usage:
 * <History sessionContext={sessionContext} object={proxy} onRequery={onRequery} />
 */
import { useInfiniteQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { formatCost, gettext, interpolate, ngettext, SkeletonChart, useSmarterQueryClient } from "@smarter/common";

import type { ProxyDetailViewProps } from "../../lib/Types";
import type { ProxyHistoryEntry } from "../../contract.gen";

import { formatInteger } from "../Usage/format";
import { apiKeyName, userName } from "../Usage/reports";

import { fetchHistoryPage, PROXY_HISTORY_QUERY_KEY } from "./api";
import { formatElapsed } from "./format";

/** The statuses from which a request failed. */
const ERROR_STATUS = 400;

/** When a request ended, in the browser's time zone, e.g. "Dec 8, 2026, 2:15:07 PM". */
function formatWhen(createdAt: string): string {
  return new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });
}

function HistoryRow({ entry }: { entry: ProxyHistoryEntry }) {
  const failed = entry.status >= ERROR_STATUS;
  return (
    <tr>
      <th scope="row" className="fw-normal text-nowrap">
        {formatWhen(entry.createdAt)}
      </th>
      <td>{userName(entry.username)}</td>
      <td>{apiKeyName(entry.keyId, entry.keyName)}</td>
      <td>
        <code>{`${entry.method} ${entry.path}`}</code>
      </td>
      <td>
        <span className={`badge ${failed ? "badge-light-danger" : "badge-light-success"}`}>{entry.status}</span>
      </td>
      <td>{entry.model || "—"}</td>
      <td>{formatInteger(entry.totalTokens)}</td>
      <td>{formatCost(entry.cost)}</td>
      <td className="text-nowrap">{formatElapsed(entry.elapsedMs)}</td>
    </tr>
  );
}

export default function History({ sessionContext, object: proxy }: ProxyDetailViewProps) {
  const errorsOnlyId = useId();
  const [errorsOnly, setErrorsOnly] = useState(false);
  const queryClient = useSmarterQueryClient();
  const query = useInfiniteQuery(
    {
      queryKey: [PROXY_HISTORY_QUERY_KEY, proxy.id, errorsOnly],
      queryFn: ({ pageParam, signal }) => fetchHistoryPage(sessionContext, proxy.id, pageParam, errorsOnly, signal),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
    queryClient,
  );

  const entries: ProxyHistoryEntry[] = [];
  for (const page of query.data?.pages ?? []) {
    entries.push(...page.entries);
  }
  const scope = query.data?.pages[0]?.scope;

  return (
    <div className="smarter-proxy-usage">
      <div className="d-flex flex-wrap gap-3 align-items-center">
        <div className="form-check mb-0">
          <input
            id={errorsOnlyId}
            type="checkbox"
            className="form-check-input"
            checked={errorsOnly}
            onChange={(event) => setErrorsOnly(event.target.checked)}
          />
          <label htmlFor={errorsOnlyId} className="form-check-label">
            {gettext("Errors only")}
          </label>
        </div>
        <button type="button" className="btn btn-sm btn-light border" onClick={() => void query.refetch()}>
          <i className="bi bi-arrow-clockwise" aria-hidden="true" /> {gettext("Refresh")}
        </button>
        {scope === "own" && <span className="smarter-proxy-usage-muted">{gettext("Your own requests only.")}</span>}
      </div>

      {query.isError && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The history failed: %(error)s"), { error: query.error.message })}
        </div>
      )}
      {query.isPending && <SkeletonChart height={200} />}

      {query.isSuccess && entries.length === 0 && (
        <p className="smarter-proxy-usage-muted">
          {errorsOnly
            ? gettext("No request through this Proxy has failed.")
            : gettext("No requests through this Proxy yet.")}
        </p>
      )}

      {entries.length > 0 && (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 smarter-proxy-usage-table">
            <thead>
              <tr className="text-muted fw-semibold">
                <th scope="col">{gettext("When")}</th>
                <th scope="col">{gettext("User")}</th>
                <th scope="col">{gettext("API key")}</th>
                <th scope="col">{gettext("Request")}</th>
                <th scope="col">{gettext("Status")}</th>
                <th scope="col">{gettext("Model")}</th>
                <th scope="col">{gettext("Tokens")}</th>
                <th scope="col">{gettext("Cost")}</th>
                <th scope="col">{gettext("Duration")}</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <HistoryRow key={entry.id} entry={entry} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {entries.length > 0 && (
        <div className="d-flex gap-3 align-items-center">
          <span className="smarter-proxy-usage-muted" role="status">
            {interpolate(ngettext("%(count)s request shown", "%(count)s requests shown", entries.length), {
              count: formatInteger(entries.length),
            })}
          </span>
          {query.hasNextPage && (
            <button
              type="button"
              className="btn btn-sm btn-light border"
              onClick={() => void query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
            >
              {query.isFetchingNextPage ? gettext("Loading…") : gettext("Load more")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
