/**
 * The dialog of the Deboard command, which takes an app and its data out of Smarter, in three steps: whether GitHub has the
 * newest version, one download with the repository and all of the data, and, only once that was downloaded, removing the
 * app from the platform.
 */
import { gettext, interpolate, Modal, ngettext, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useId, useState, type ReactNode } from "react";

import type { AppDeboard, AppDifference, AppFolder, AppProjectDetail, AppRemovedItem } from "../contract.gen";
import { deboardLink, fetchDeboard, prepareDeboard, PROJECTS_QUERY_KEY, removeApp } from "../lib/api";

/** How often the download's progress is read while a worker makes it. */
const PROGRESS_MILLISECONDS = 2000;

const BYTES_PER_MEGABYTE = 1024 * 1024;

export interface DeboardDialogProps {
  sessionContext: SessionContext;
  detail: AppProjectDetail;
  onClose: () => void;
  /** Opens the page that connects a folder instead. */
  onConnect: () => void;
}

/** What GitHub doesn't have yet, in plain sentences. Empty if it has everything. */
function unsyncedReasons(folder: AppFolder): string[] {
  const reasons = [];
  if (folder.conflicts.length > 0) {
    reasons.push(
      interpolate(
        ngettext(
          "%(count)s file changed both in your folder and here. App Builder helps you to choose a version.",
          "%(count)s files changed both in your folder and here. App Builder helps you to choose a version of each.",
          folder.conflicts.length,
        ),
        { count: folder.conflicts.length },
      ),
    );
  }
  if (folder.changes.length > 0) {
    reasons.push(
      interpolate(
        ngettext(
          "%(count)s changed file isn't committed yet. Use Commit.",
          "%(count)s changed files aren't committed yet. Use Commit.",
          folder.changes.length,
        ),
        { count: folder.changes.length },
      ),
    );
  }
  if (!folder.hasRemote) {
    reasons.push(
      gettext("Your folder isn't linked to a repository on GitHub. Git and GitHub, on the left, shows how."),
    );
    return reasons;
  }
  if (folder.ahead > 0) {
    reasons.push(
      interpolate(
        ngettext(
          "%(count)s commit isn't on GitHub yet. Use Push.",
          "%(count)s commits aren't on GitHub yet. Use Push.",
          folder.ahead,
        ),
        { count: folder.ahead },
      ),
    );
  }
  if (folder.behind > 0) {
    reasons.push(
      interpolate(
        ngettext(
          "%(count)s commit is on GitHub and not in your folder. Use Pull.",
          "%(count)s commits are on GitHub and not in your folder. Use Pull.",
          folder.behind,
        ),
        { count: folder.behind },
      ),
    );
  }
  return reasons;
}

/** Whether GitHub has the app's newest version. */
function RepositoryStep({ folder, onConnect }: { folder: AppFolder; onConnect: () => void }) {
  if (!folder.isConnected) {
    return (
      <>
        <p>
          {gettext(
            "Your folder isn't connected, so App Builder can't tell whether GitHub has the newest version of your app. The download below has every file either way.",
          )}
        </p>
        <button type="button" className="btn btn-sm btn-secondary" onClick={onConnect}>
          {gettext("Connect a folder")}
        </button>
      </>
    );
  }
  const reasons = unsyncedReasons(folder);
  if (reasons.length === 0) {
    return <p className="mb-0">{gettext("GitHub has the newest version of every file.")}</p>;
  }
  return (
    <ul className="mb-0">
      {reasons.map((reason) => (
        <li key={reason}>{reason}</li>
      ))}
    </ul>
  );
}

function progressText(step: AppDeboard["step"]): string {
  if (step === "comparing") return gettext("Comparing your files with the platform…");
  if (step === "databases") return gettext("Copying your app's databases…");
  if (step === "files") return gettext("Copying the files that your app keeps…");
  if (step === "saving") return gettext("Saving the download…");
  return gettext("Waiting to start…");
}

function differenceText({ state, fields }: AppDifference): string {
  if (state === "new") return gettext("It was never applied.");
  if (state === "modified") return gettext("The file changed since it was applied.");
  if (state === "deleted") return gettext("The file was deleted, and the platform still has what it made.");
  if (state === "missing") return gettext("The platform doesn't have it any more, or has it under another name.");
  if (state === "unknown") return gettext("Smarter could not compare it.");
  return interpolate(gettext("It was changed on the platform: %(fields)s."), { fields: fields.join(", ") });
}

/** What the app's files and the platform disagree on. */
function Differences({ differences }: { differences: AppDifference[] }) {
  if (differences.length === 0) {
    return <p>{gettext("Your app's files and the platform agree.")}</p>;
  }
  return (
    <>
      <p>
        {gettext(
          "Your app's files and the platform disagree on these. Apply, or tell App Builder in the chat, to put it right, and then prepare the download again.",
        )}
      </p>
      <ul className="smarter-app-builder-apply" aria-label={gettext("Differences")}>
        {differences.map((difference) => (
          <li key={difference.path}>
            <span>
              <strong>{difference.name}</strong> {difference.kind}
              <small>{differenceText(difference)}</small>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** What is in the download besides the repository. */
function Contents({ deboard }: { deboard: AppDeboard }) {
  const { databases, fileStores, leftOut, madeAt } = deboard;
  const stored = [...databases, ...fileStores];
  const time = madeAt ? new Date(madeAt).toLocaleString() : "";
  return (
    <>
      <p>
        {stored.length > 0
          ? interpolate(gettext("It has your app's files, and all of the data in %(names)s."), {
              names: stored.join(", "),
            })
          : gettext("It has your app's files. Smarter keeps no data for your app.")}{" "}
        {leftOut.length > 0 && interpolate(gettext("These are empty: %(names)s."), { names: leftOut.join(", ") })}
      </p>
      <p>
        {interpolate(
          gettext(
            "It was made on %(time)s, and what your app saved after that isn't in it. Your passwords and keys are listed by name only.",
          ),
          { time },
        )}
      </p>
    </>
  );
}

interface DownloadStepProps {
  deboard: AppDeboard;
  isBusy: boolean;
  onPrepare: () => void;
  onDownload: () => void;
}

/** The one file with everything: prepared by a worker, and then downloaded. */
function DownloadStep({ deboard, isBusy, onPrepare, onDownload }: DownloadStepProps) {
  const { status, step, problem, hasLink, differences, sizeBytes } = deboard;
  if (status === "waiting" || status === "running") {
    return (
      <p className="mb-0" role="status">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" /> {progressText(step)}
      </p>
    );
  }
  if (status === "ready") {
    const size = (sizeBytes / BYTES_PER_MEGABYTE).toLocaleString(undefined, { maximumFractionDigits: 1 });
    return (
      <>
        <Differences differences={differences} />
        <Contents deboard={deboard} />
        {!hasLink && <p>{gettext("The link of this download has expired. Prepare it again to get a new one.")}</p>}
        <div className="d-flex gap-2">
          {hasLink && (
            <button type="button" className="btn btn-sm btn-primary" disabled={isBusy} onClick={onDownload}>
              {interpolate(gettext("Download (%(size)s MB)"), { size })}
            </button>
          )}
          <button type="button" className="btn btn-sm btn-secondary" disabled={isBusy} onClick={onPrepare}>
            {gettext("Prepare it again")}
          </button>
        </div>
      </>
    );
  }
  return (
    <>
      {status === "failed" && (
        <div className="alert alert-danger py-2" role="alert">
          {problem || gettext("The download could not be made. Please try again.")}
        </div>
      )}
      <p>
        {gettext(
          "One zip file with every file of your app, a complete SQL copy of each of its databases, and every file that it keeps. Smarter compares your app's files with the platform on the way.",
        )}
      </p>
      <button type="button" className="btn btn-sm btn-primary" disabled={isBusy} onClick={onPrepare}>
        {gettext("Prepare the download")}
      </button>
    </>
  );
}

/** What became of each part of the app. */
function Removed({ results }: { results: AppRemovedItem[] }) {
  const isGone = results.every(({ status }) => status === "deleted");
  return (
    <>
      <p role="status">
        {isGone
          ? gettext("Your app is no longer on the platform.")
          : gettext("Some of your app is still on the platform, because something else uses it.")}
      </p>
      <ul className="smarter-app-builder-apply">
        {results.map(({ path, kind, name, status, message }) => (
          <li key={path}>
            <span>
              <strong>{name}</strong> {kind}
              {message && <small>{message}</small>}
            </span>
            <em className={status === "kept" ? "smarter-app-builder-apply-failed" : undefined}>
              {status === "deleted" ? gettext("Removed") : gettext("Kept")}
            </em>
          </li>
        ))}
      </ul>
      <p className="mb-0">
        {gettext(
          "This project is still here, so you can apply your app again. Delete removes the project, with its conversation.",
        )}
      </p>
    </>
  );
}

/** Removes the app, once the person says that they have what they need. */
function RemoveStep({ isBusy, onRemove }: { isBusy: boolean; onRemove: () => void }) {
  const checkboxId = useId();
  const [isSure, setIsSure] = useState(false);
  return (
    <>
      <p>
        {gettext(
          "This deletes everything that your app made on the platform. It stops working for everyone who uses it, and its databases and files are deleted. Smarter keeps a last copy of those for 30 days, which an administrator of the platform can bring back.",
        )}
      </p>
      <p>
        {gettext("The passwords and keys that you entered stay in your Secrets, in case something else uses them.")}
      </p>
      <div className="form-check mb-3">
        <input
          id={checkboxId}
          type="checkbox"
          className="form-check-input"
          checked={isSure}
          onChange={(event) => setIsSure(event.target.checked)}
        />
        <label htmlFor={checkboxId} className="form-check-label">
          {gettext("I have opened the download, and it has what I need.")}
        </label>
      </div>
      <button type="button" className="btn btn-sm btn-danger" disabled={!isSure || isBusy} onClick={onRemove}>
        {gettext("Remove this app from Smarter")}
      </button>
    </>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section className="smarter-app-builder-step" aria-labelledby={titleId}>
      <h6 id={titleId}>{title}</h6>
      {children}
    </section>
  );
}

export function DeboardDialog({ sessionContext, detail, onClose, onConnect }: DeboardDialogProps) {
  const queryClient = useSmarterQueryClient();
  const projectId = detail.project.id;
  const queryKey = [PROJECTS_QUERY_KEY, "deboard", projectId];
  const progress = useQuery(
    {
      queryKey,
      queryFn: ({ signal }) => fetchDeboard(sessionContext, projectId, signal),
      refetchInterval: ({ state }) => {
        const status = state.data?.status;
        return status === "waiting" || status === "running" ? PROGRESS_MILLISECONDS : false;
      },
    },
    queryClient,
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const preparing = useMutation(
    {
      mutationFn: () => prepareDeboard(sessionContext, projectId),
      onSuccess: (deboard) => queryClient.setQueryData(queryKey, deboard),
    },
    queryClient,
  );
  const downloading = useMutation(
    {
      mutationFn: () => deboardLink(sessionContext, projectId),
      onSuccess: ({ url }) => {
        // the storage answers with an attachment, so the browser saves it and stays on this page.
        const link = document.createElement("a");
        link.href = url;
        link.click();
      },
      onSettled: refresh,
    },
    queryClient,
  );
  const removing = useMutation(
    {
      mutationFn: () => removeApp(sessionContext, projectId),
      onSettled: () => queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY] }),
    },
    queryClient,
  );
  const title = gettext("Take this app out of Smarter");
  if (removing.data) {
    return (
      <Modal show title={title} onClose={onClose} size="lg">
        <Removed results={removing.data.results} />
      </Modal>
    );
  }
  const error = progress.error ?? preparing.error ?? downloading.error ?? removing.error;
  const isBusy = preparing.isPending || downloading.isPending || removing.isPending;
  const deboard = progress.data;
  return (
    <Modal show title={title} onClose={onClose} size="lg">
      <p>{gettext("Your app and its data are yours. Take them with you whenever you like.")}</p>
      <Step title={gettext("1. Your files on GitHub")}>
        <RepositoryStep folder={detail.folder} onConnect={onConnect} />
      </Step>
      <Step title={gettext("2. Everything in one download")}>
        {deboard ? (
          <DownloadStep
            deboard={deboard}
            isBusy={isBusy}
            onPrepare={() => preparing.mutate()}
            onDownload={() => downloading.mutate()}
          />
        ) : (
          !progress.error && <p className="mb-0">{gettext("Loading…")}</p>
        )}
      </Step>
      <Step title={gettext("3. Remove it from Smarter")}>
        {deboard?.isDownloaded ? (
          <RemoveStep isBusy={isBusy} onRemove={() => removing.mutate()} />
        ) : (
          <p className="mb-0">
            {gettext("This is up to you, and possible once you have downloaded your app, so that nothing is lost.")}
          </p>
        )}
      </Step>
      {error && (
        <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
          {error.message}
        </div>
      )}
    </Modal>
  );
}
