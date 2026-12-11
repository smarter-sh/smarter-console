/**
 * ResourceHistory React Component
 *
 * The History tab of an LLMClient's, API key's, Custom Domain's, LLM tool's, Extension's or MCPClient's detail: its
 * requests, newest first, as the user may see them: when, who, with which API key, the command and what it was sent
 * to, the status, the model, the calls, the tokens and the cost. For a tool, its requests are the prompts whose LLM
 * called it. It shows a page of them, and Load more fetches the next, with the cursor that the backend returns (see
 * ./api), so a history of many thousands of requests never loads at once. Errors only shows the requests that failed.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - kind (ResourceReportKind): The resource's kind, e.g. "llmclient", which chooses the api's url.
 * - resourceId (string): The resource's id in the api's urls: its id, an API key's key id, or an Extension's slug.
 *
 * Usage:
 * <ResourceHistory sessionContext={sessionContext} kind="llmclient" resourceId={String(llmclient.id)} />
 */
import { useInfiniteQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { formatCost } from "../../components/ApiKeyManager/format";
import { SkeletonChart } from "../../components/Skeleton";
import { gettext, interpolate, ngettext } from "../../lib/i18n";
import { useSmarterQueryClient } from "../../lib/query";
import type { SessionContext } from "../../lib/Types";
import { formatInteger } from "../format";
import { apiKeyName } from "../reports";
import "../styles.css";

import { fetchHistoryPage, RESOURCE_HISTORY_QUERY_KEY, type ResourceReportKind } from "./api";
import type { ResourceHistoryEntry } from "./contract.gen";
import { resourceUserName } from "./reports";

export interface ResourceHistoryProps {
  sessionContext: SessionContext;
  kind: ResourceReportKind;
  resourceId: string;
}

/** The statuses from which a request failed. */
const ERROR_STATUS = 400;

/** When a request ended, in the browser's time zone, e.g. "Dec 8, 2026, 2:15:07 PM". */
function formatWhen(createdAt: string): string {
  return new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });
}

/** What a request was: its command and what it was about, e.g. "prompt Chat", and what it was sent to, if anything. */
export function requestName(entry: Pick<ResourceHistoryEntry, "command" | "thing" | "targetName">): string {
  const request = [entry.command, entry.thing].filter(Boolean).join(" ");
  if (!entry.targetName) return request;
  return interpolate(gettext("%(request)s → %(target)s"), { request, target: entry.targetName });
}

function HistoryRow({ entry }: { entry: ResourceHistoryEntry }) {
  const failed = entry.status >= ERROR_STATUS;
  return (
    <tr>
      <th scope="row" className="fw-normal text-nowrap">
        {formatWhen(entry.createdAt)}
      </th>
      <td>{resourceUserName({ userProfileId: entry.userProfileId, username: entry.username })}</td>
      <td>{apiKeyName(entry.keyId, entry.keyName)}</td>
      <td>
        <code>{requestName(entry)}</code>
      </td>
      <td>
        <span className={`badge ${failed ? "badge-light-danger" : "badge-light-success"}`}>{entry.status}</span>
      </td>
      <td>{entry.model || "—"}</td>
      <td className="text-end">{formatInteger(entry.calls)}</td>
      <td className="text-end">{formatInteger(entry.totalTokens)}</td>
      <td className="text-end">{formatCost(entry.cost)}</td>
    </tr>
  );
}

export function ResourceHistory({ sessionContext, kind, resourceId }: ResourceHistoryProps) {
  const errorsOnlyId = useId();
  const [errorsOnly, setErrorsOnly] = useState(false);
  const queryClient = useSmarterQueryClient();
  const query = useInfiniteQuery(
    {
      queryKey: [RESOURCE_HISTORY_QUERY_KEY, kind, resourceId, errorsOnly],
      queryFn: ({ pageParam, signal }) =>
        fetchHistoryPage(sessionContext, kind, resourceId, pageParam, errorsOnly, signal),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
    queryClient,
  );

  const entries: ResourceHistoryEntry[] = [];
  for (const page of query.data?.pages ?? []) {
    entries.push(...page.entries);
  }
  const scope = query.data?.pages[0]?.scope;

  return (
    <div className="smarter-reports">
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
        {scope === "own" && <span className="smarter-report-muted">{gettext("Your own requests only.")}</span>}
      </div>

      {query.isError && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The history failed: %(error)s"), { error: query.error.message })}
        </div>
      )}
      {query.isPending && <SkeletonChart height={200} />}

      {query.isSuccess && entries.length === 0 && (
        <p className="smarter-report-muted">
          {errorsOnly ? gettext("No request has failed.") : gettext("No requests yet.")}
        </p>
      )}

      {entries.length > 0 && (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 smarter-report-table">
            <thead>
              <tr className="text-muted fw-semibold">
                <th scope="col">{gettext("When")}</th>
                <th scope="col">{gettext("User")}</th>
                <th scope="col">{gettext("API key")}</th>
                <th scope="col">{gettext("Request")}</th>
                <th scope="col">{gettext("Status")}</th>
                <th scope="col">{gettext("Model")}</th>
                <th scope="col" className="text-end">
                  {gettext("Calls")}
                </th>
                <th scope="col" className="text-end">
                  {gettext("Tokens")}
                </th>
                <th scope="col" className="text-end">
                  {gettext("Cost")}
                </th>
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
          <span className="smarter-report-muted" role="status">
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

export default ResourceHistory;
