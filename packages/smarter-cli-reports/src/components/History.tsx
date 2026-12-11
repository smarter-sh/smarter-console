/**
 * History React Component
 *
 * The History tab of the CLI Activity page: the cli's commands, newest first, as the user may see them: when, who,
 * with which API key, the command and the resource that it was sent to, its status, and its message, e.g. the error
 * that it answered. It shows a page of them, and Load more fetches the next, with the cursor that the backend returns
 * (see ../lib/api), so a history of many thousands of commands never loads at once. Errors only shows the commands
 * that failed, and Changes only the apply, delete, deploy and undeploy commands.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 *
 * Usage:
 * <History sessionContext={sessionContext} />
 */
import {
  gettext,
  interpolate,
  ngettext,
  SkeletonChart,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import { apiKeyName, formatInteger, formatWhen } from "@smarter/common/reports";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import type { CliHistoryEntry } from "../contract.gen";
import { CLI_HISTORY_QUERY_KEY, fetchHistoryPage } from "../lib/api";
import { cliUserName, commandName } from "../lib/reports";

export interface HistoryProps {
  sessionContext: SessionContext;
}

/** The statuses from which a command failed. */
const ERROR_STATUS = 400;

function HistoryRow({ entry }: { entry: CliHistoryEntry }) {
  const failed = entry.status >= ERROR_STATUS;
  return (
    <tr>
      <th scope="row" className="fw-normal text-nowrap">
        {formatWhen(entry.createdAt)}
      </th>
      <td>{cliUserName(entry)}</td>
      <td>{apiKeyName(entry.keyId, entry.keyName)}</td>
      <td>
        <code>{commandName(entry)}</code>
      </td>
      <td>
        <span className={`badge ${failed ? "badge-light-danger" : "badge-light-success"}`}>{entry.status}</span>
      </td>
      <td className={failed ? "text-danger" : undefined}>{entry.message || "—"}</td>
    </tr>
  );
}

/** A checkbox of the history's filters. */
function Filter({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  return (
    <div className="form-check mb-0">
      <input
        id={id}
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label htmlFor={id} className="form-check-label">
        {label}
      </label>
    </div>
  );
}

/** What the history says when it has no commands. */
function emptyMessage(errorsOnly: boolean, changesOnly: boolean): string {
  if (errorsOnly) return gettext("No command has failed.");
  if (changesOnly) return gettext("No command has changed a resource.");
  return gettext("No commands yet.");
}

export function History({ sessionContext }: HistoryProps) {
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [changesOnly, setChangesOnly] = useState(false);
  const queryClient = useSmarterQueryClient();
  const query = useInfiniteQuery(
    {
      queryKey: [CLI_HISTORY_QUERY_KEY, errorsOnly, changesOnly],
      queryFn: ({ pageParam, signal }) =>
        fetchHistoryPage(sessionContext, { before: pageParam, errorsOnly, changesOnly }, signal),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
    queryClient,
  );

  const entries: CliHistoryEntry[] = [];
  for (const page of query.data?.pages ?? []) {
    entries.push(...page.entries);
  }
  const scope = query.data?.pages[0]?.scope;

  return (
    <div className="smarter-reports">
      <div className="d-flex flex-wrap gap-3 align-items-center">
        <Filter label={gettext("Errors only")} checked={errorsOnly} onChange={setErrorsOnly} />
        <Filter label={gettext("Changes only")} checked={changesOnly} onChange={setChangesOnly} />
        <button type="button" className="btn btn-sm btn-light border" onClick={() => void query.refetch()}>
          <i className="bi bi-arrow-clockwise" aria-hidden="true" /> {gettext("Refresh")}
        </button>
        {scope === "own" && <span className="smarter-report-muted">{gettext("Your own commands only.")}</span>}
      </div>

      {query.isError && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {interpolate(gettext("The history failed: %(error)s"), { error: query.error.message })}
        </div>
      )}
      {query.isPending && <SkeletonChart height={200} />}

      {query.isSuccess && entries.length === 0 && (
        <p className="smarter-report-muted">{emptyMessage(errorsOnly, changesOnly)}</p>
      )}

      {entries.length > 0 && (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 smarter-report-table">
            <thead>
              <tr className="text-muted fw-semibold">
                <th scope="col">{gettext("When")}</th>
                <th scope="col">{gettext("User")}</th>
                <th scope="col">{gettext("API key")}</th>
                <th scope="col">{gettext("Command")}</th>
                <th scope="col">{gettext("Status")}</th>
                <th scope="col">{gettext("Message")}</th>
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
            {interpolate(ngettext("%(count)s command shown", "%(count)s commands shown", entries.length), {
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

export default History;
