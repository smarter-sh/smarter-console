/**
 * RecentActivity dashboard widget.
 *
 * This component renders one page of the journaled activity that the user may
 * see, newest first, from the Smarter journal: the manifest commands that change
 * something (apply, delete, deploy, undeploy), and the requests that use an
 * LLM's tokens (an LLMClient's prompt, a Proxy's passthrough). Each row has
 * when it ran, who ran it, the command, the kind of resource, the tokens that
 * it used, and its message, with failed commands highlighted. A superuser sees
 * everyone's activity, a staff user their account's, and anyone else their own:
 * the api decides, and says which in its ``scope``. The pager under the table
 * goes farther back in time, and each row's timestamp is a link that opens its journal
 * entry, with its request and response, in a dialog (see EntryDetail).
 *
 * :param sessionContext: Session context used for authenticated requests.
 * :type sessionContext: SessionContext
 * :param apiUrl: Endpoint used to request the recent activity.
 * :type apiUrl: str
 *
 * :returns: A JSX element containing the recent activity card.
 * :rtype: JSX.Element
 *
 * :example:
 *
 *     <RecentActivity sessionContext={sessionContext} apiUrl="/api/web/dashboard/activity/" />
 */
import { useState } from "react";
import { formatCount, gettext, interpolate, interpolateNodes, PaginationControls, SkeletonRows } from "@smarter/common";
import type { PageDescription, SessionContext, SkeletonColumn } from "@smarter/common";

import useDashboardApi from "../../hooks/useDashboardApi";
import EntryDetail from "./EntryDetail";
import "./styles.css";

export interface ActivityItem {
  /** The journal entry's key, which opens its detail. Missing from an older backend. */
  key?: string;
  created_at: string | null;
  user: string | null;
  thing: string;
  command: string;
  status_code: number;
  message: string | null;
  /** Missing from an older backend, which doesn't report tokens. */
  total_tokens?: number | null;
}

/** Whose activity the user sees: everyone's, their account's, or their own. */
export type ActivityScope = "all" | "account" | "own";

export interface ActivityData {
  journal_enabled: boolean;
  scope: ActivityScope;
  items: ActivityItem[];
  /** Missing from an older backend, whose activity isn't paged. */
  pagination?: PageDescription;
}

interface RecentActivityProps {
  sessionContext: SessionContext;
  apiUrl: string;
}

/** The card's subtitle, which says whose activity it lists. */
function subtitle(scope: ActivityScope | undefined): string {
  if (scope === "all") return gettext("Everyone's latest manifest commands and prompts");
  if (scope === "account") return gettext("Your account's latest manifest commands and prompts");
  return gettext("Your latest manifest commands and prompts");
}

interface ActivityRowProps {
  item: ActivityItem;
  showUser: boolean;
  /** Opens the detail of the row's journal entry. */
  onOpen: (key: string) => void;
}

function ActivityRow({ item, showUser, onOpen }: ActivityRowProps) {
  const failed = item.status_code >= 400;
  const tokens = item.total_tokens;
  // when the entry was journaled, the link that opens its detail.
  const when = item.created_at ? new Date(item.created_at).toLocaleString() : gettext("Details");
  return (
    <tr className={failed ? "recent-activity-failed" : undefined}>
      <td className="text-nowrap fs-7">
        {item.key ? (
          <button
            type="button"
            className="recent-activity-link fs-7 text-nowrap"
            title={gettext("Show the journal entry")}
            aria-label={interpolate(gettext("Details of %(command)s %(thing)s"), {
              command: item.command,
              thing: item.thing,
            })}
            onClick={() => onOpen(item.key as string)}
          >
            {when}
          </button>
        ) : (
          <span className="text-gray-500">{when}</span>
        )}
      </td>
      {showUser && (
        // Translators: the user of a journaled request that no one signed in to send.
        <td className="text-nowrap text-gray-700 fs-7">{item.user ?? gettext("anonymous")}</td>
      )}
      <td>
        <span className={`badge ${failed ? "badge-light-danger" : "badge-light-success"} fs-8`}>{item.command}</span>
      </td>
      <td className="fw-bold text-gray-800 fs-7">{item.thing}</td>
      <td
        className="text-nowrap text-end text-gray-700 fs-7"
        title={
          tokens == null ? undefined : interpolate(gettext("%(count)s tokens"), { count: tokens.toLocaleString() })
        }
      >
        {tokens != null && formatCount(tokens)}
      </td>
      <td className={`fs-7 ${failed ? "text-danger" : "text-gray-600"}`}>
        {item.message ?? interpolate(gettext("HTTP %(status_code)s"), { status_code: item.status_code })}
      </td>
    </tr>
  );
}

function ActivityHeader({ showUser }: { showUser: boolean }) {
  return (
    <thead>
      <tr className="text-gray-500 fw-semibold fs-8 text-uppercase">
        {/* Translators: the column of the date and time that a command ran. */}
        <th>{gettext("When")}</th>
        {showUser && <th>{gettext("User")}</th>}
        <th>{gettext("Command")}</th>
        <th>{gettext("Resource")}</th>
        <th className="text-end">{gettext("Tokens")}</th>
        <th>{gettext("Message")}</th>
      </tr>
    </thead>
  );
}

/** How many rows the skeleton shows, of a page of the activity. */
const SKELETON_ROWS = 5;

/**
 * The columns of the skeleton rows, ActivityRow's: the date, the command, the resource, the tokens and the message.
 */
const SKELETON_COLUMNS: SkeletonColumn[] = ["text-nowrap", "", "", "text-end", ""];

function RecentActivity({ sessionContext, apiUrl }: RecentActivityProps) {
  const [page, setPage] = useState(1);
  // the journal entry whose detail is open, by its key.
  const [openKey, setOpenKey] = useState<string | null>(null);
  const { data, error } = useDashboardApi<ActivityData>(sessionContext, apiUrl, { body: { page } });
  // the user column, unless every row is the user's own.
  const showUser = data !== null && data.scope !== "own";

  let body;
  if (error) {
    body = (
      <div className="text-danger fs-7">
        {interpolateNodes(gettext("Failed to load recent activity: %(error)s"), { error })}
      </div>
    );
  } else if (!data) {
    // the table, with skeleton rows of its own columns.
    body = (
      <div className="table-responsive">
        <table className="table table-row-dashed align-middle gs-0 gy-2 mb-0">
          <tbody>
            <SkeletonRows count={SKELETON_ROWS} columns={SKELETON_COLUMNS} />
          </tbody>
        </table>
      </div>
    );
  } else if (data.items.length === 0) {
    body = (
      <div className="text-muted fs-7">
        {data.journal_enabled
          ? gettext("No recent activity. Apply, deploy or delete a manifest, or send a prompt, and it will show here.")
          : gettext("Activity journaling is turned off (waffle switch enable_journal).")}
      </div>
    );
  } else {
    body = (
      <>
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle gs-0 gy-2 mb-0">
            <ActivityHeader showUser={showUser} />
            <tbody>
              {data.items.map((item, index) => (
                <ActivityRow
                  key={item.key ?? `${item.created_at}-${index}`}
                  item={item}
                  showUser={showUser}
                  onOpen={setOpenKey}
                />
              ))}
            </tbody>
          </table>
        </div>
        {/* an older backend, whose activity isn't paged, sends no pagination. */}
        {data.pagination && (
          <PaginationControls
            pagination={data.pagination}
            // the page shown stays while the one asked for loads.
            disabled={data.pagination.page !== page}
            onPage={setPage}
          />
        )}
      </>
    );
  }

  return (
    <section id="recent-activity" aria-label={gettext("Recent Activity")} className="card border-transparent">
      <div className="card-header border-0 pt-5">
        <h3 className="card-title align-items-start flex-column">
          <span className="card-label fw-bold text-gray-900">{gettext("Recent Activity")}</span>
          <span className="text-muted mt-1 fw-semibold fs-7">{subtitle(data?.scope)}</span>
        </h3>
      </div>
      <div className="card-body pt-3">{body}</div>
      {openKey && (
        <EntryDetail
          sessionContext={sessionContext}
          apiUrl={apiUrl}
          entryKey={openKey}
          onClose={() => setOpenKey(null)}
        />
      )}
    </section>
  );
}

export default RecentActivity;
