/**
 * The SQL Scripts tab of a Database's detail: the numbered scripts that make the database what it is, which App Builder
 * writes. The owner reads each one here, and approves it. A worker then backs the database up and runs the script.
 */
import {
  DetailValue,
  gettext,
  interpolate,
  Modal,
  SkeletonText,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { DatabaseScriptRow } from "../contract.gen";
import { approveScript, fetchScripts, SCRIPTS_QUERY_KEY } from "../lib/api";
import type { Database, StoredDataViewProps } from "../lib/Types";

/** How often the list is read again while a worker has a script to run, in milliseconds. */
const RUNNING_REFRESH_MS = 3000;

/** What a script's status says, and its badge's color. */
function statusLook(status: DatabaseScriptRow["status"]): [string, string] {
  switch (status) {
    case "proposed":
      return [gettext("Waiting for you"), "badge-light-warning"];
    case "approved":
      return [gettext("Approved"), "badge-light-primary"];
    case "running":
      return [gettext("Running"), "badge-light-primary"];
    case "done":
      return [gettext("Done"), "badge-light-success"];
    default:
      return [gettext("Failed"), "badge-light-danger"];
  }
}

/** Whether a worker still has something to do. An approved script behind one that failed waits for its correction. */
function isWorking(scripts: DatabaseScriptRow[]): boolean {
  const next = scripts.find((script) => script.status !== "done");
  return next?.status === "approved" || next?.status === "running";
}

/** One script: its name and status, its statements, and the button that approves it. */
function Script({ script, onApprove }: { script: DatabaseScriptRow; onApprove: () => void }) {
  const [label, color] = statusLook(script.status);
  return (
    <section className="mb-8" aria-label={script.fileName}>
      <div className="d-flex align-items-center gap-3 mb-2">
        <h3 className="fs-5 mb-0">{script.fileName}</h3>
        <span className={`badge ${color}`}>{label}</span>
        {script.status === "proposed" && (
          <button type="button" className="btn btn-sm btn-primary ms-auto" onClick={onApprove}>
            {gettext("Approve and run")}
          </button>
        )}
      </div>
      {script.error && (
        <div className="alert alert-danger py-2" role="alert">
          {script.error}
        </div>
      )}
      <DetailValue value={script.sql} type="sql" />
    </section>
  );
}

/** Asks before a script runs, and says why it couldn't be approved. */
function ApproveDialog({
  script,
  error,
  onOk,
  onCancel,
}: {
  script: DatabaseScriptRow;
  error: string;
  onOk: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      show
      title={interpolate(gettext("Run %(script)s?"), { script: script.fileName })}
      onOk={onOk}
      onCancel={onCancel}
    >
      <p className="mb-0">
        {gettext("Smarter backs the database up, then runs the script once. A script that has run can't be changed.")}
      </p>
      {error && (
        <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
          {error}
        </div>
      )}
    </Modal>
  );
}

/** The scripts of a Database, or why there are none to see. */
function Scripts({ sessionContext, databaseId }: { sessionContext: SessionContext; databaseId: number }) {
  const queryClient = useSmarterQueryClient();
  const [asked, setAsked] = useState<DatabaseScriptRow | null>(null);
  const query = useQuery(
    {
      queryKey: [SCRIPTS_QUERY_KEY, databaseId],
      queryFn: ({ signal }) => fetchScripts(sessionContext, databaseId, signal),
      refetchInterval: ({ state }) => (isWorking(state.data?.scripts ?? []) ? RUNNING_REFRESH_MS : false),
    },
    queryClient,
  );
  const approval = useMutation(
    {
      mutationFn: (script: DatabaseScriptRow) => approveScript(sessionContext, databaseId, script),
      onSuccess: () => setAsked(null),
      // a refused script may have been rewritten: the person must see the new one.
      onSettled: () => queryClient.invalidateQueries({ queryKey: [SCRIPTS_QUERY_KEY, databaseId] }),
    },
    queryClient,
  );
  const ask = (script: DatabaseScriptRow) => {
    approval.reset();
    setAsked(script);
  };
  const approve = () => {
    if (asked && !approval.isPending) approval.mutate(asked);
  };

  if (query.isPending) return <SkeletonText />;
  if (query.isError) {
    return (
      <div className="alert alert-danger" role="alert">
        {query.error.message}
      </div>
    );
  }
  const { scripts } = query.data;
  if (scripts.length === 0) {
    return (
      <p className="text-muted">
        {gettext("There are no scripts yet. App Builder writes them, and you approve each one before it runs.")}
      </p>
    );
  }
  return (
    <>
      <p className="text-muted">
        {gettext("These scripts, in this order, made the database's tables. Read each new one before you approve it.")}
      </p>
      {scripts.map((script) => (
        <Script key={script.number} script={script} onApprove={() => ask(script)} />
      ))}
      {asked && (
        <ApproveDialog
          script={asked}
          error={approval.error?.message ?? ""}
          onOk={approve}
          onCancel={() => setAsked(null)}
        />
      )}
    </>
  );
}

export function ScriptsTab({ sessionContext, object }: StoredDataViewProps<Database>) {
  return <Scripts sessionContext={sessionContext} databaseId={object.id} />;
}
