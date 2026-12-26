/**
 * The dialog of the Apply command: what will be created or updated on the platform, for the person to agree to, and then what became of
 * each part of it. It applies as App Builder does when the person allows it in the chat.
 */
import { gettext, interpolate, Modal, ngettext, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { AppApplyItem, AppManifestItem, AppProjectDetail } from "../contract.gen";
import { applyManifests, PROJECTS_QUERY_KEY } from "../lib/api";
import { manifestsToApply } from "../lib/apps";
import { useLive } from "../lib/live";

export interface ApplyDialogProps {
  sessionContext: SessionContext;
  detail: AppProjectDetail;
  onClose: () => void;
}

function resultLabel(status: AppApplyItem["status"]): string {
  if (status === "applied") return gettext("Applied");
  if (status === "failed") return gettext("Failed");
  return gettext("Not applied");
}

/** What became of each manifest. */
function Results({ results }: { results: AppApplyItem[] }) {
  if (results.length === 0) return <p className="mb-0">{gettext("There was nothing left to apply.")}</p>;
  const isApplied = results.every(({ status }) => status === "applied");
  return (
    <>
      <p role="status">
        {isApplied ? gettext("Your app is on the platform.") : gettext("Some of your app could not be applied.")}
      </p>
      <ul className="smarter-app-builder-apply">
        {results.map(({ path, kind, name, status, message, url }) => (
          <li key={path}>
            <span>
              <strong>{name}</strong> {kind}
              {message && <small>{message}</small>}
              {url && (
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {gettext("Try it in the workbench")} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                </a>
              )}
            </span>
            <em className={`smarter-app-builder-apply-${status}`}>{resultLabel(status)}</em>
          </li>
        ))}
      </ul>
      {!isApplied && (
        <p className="mb-0">{gettext("Tell App Builder in the chat, and it will help you to put this right.")}</p>
      )}
    </>
  );
}

interface QuestionProps {
  manifests: AppManifestItem[];
  missingSecrets: number;
  /** When the person agreed, in milliseconds, or null until then. */
  startedAt: number | null;
}

/** What the person is asked to agree to, and, once they have, what became of each part so far. */
function Question({ manifests, missingSecrets, startedAt }: QuestionProps) {
  const { applied } = useLive();
  const label = ({ id, state }: AppManifestItem) => {
    const outcome = applied.get(id);
    if (startedAt !== null && outcome && outcome.at >= startedAt) {
      const status = outcome.isApplied ? "applied" : "failed";
      return <em className={`smarter-app-builder-apply-${status}`}>{resultLabel(status)}</em>;
    }
    return <em>{state === "new" ? gettext("New") : gettext("Changed")}</em>;
  };
  return (
    <>
      <p>{gettext("Smarter creates or updates these on the platform, in your account:")}</p>
      <ul className="smarter-app-builder-apply">
        {manifests.map((manifest) => (
          <li key={manifest.path}>
            <span>
              <strong>{manifest.name}</strong> {manifest.kind}
            </span>
            {label(manifest)}
          </li>
        ))}
      </ul>
      {missingSecrets > 0 && (
        <p className="alert alert-warning py-2 mb-0">
          {interpolate(
            ngettext(
              "Your app needs %(count)s password or key that you haven't entered yet. Enter it first, under Passwords and keys.",
              "Your app needs %(count)s passwords or keys that you haven't entered yet. Enter them first, under Passwords and keys.",
              missingSecrets,
            ),
            { count: missingSecrets },
          )}
        </p>
      )}
    </>
  );
}

export function ApplyDialog({ sessionContext, detail, onClose }: ApplyDialogProps) {
  const queryClient = useSmarterQueryClient();
  // what the person agrees to is what the dialog opened with, whatever App Builder writes in the meantime.
  const [manifests] = useState(() => manifestsToApply(detail));
  const projectId = detail.project.id;
  const applying = useMutation(
    {
      mutationFn: () =>
        applyManifests(
          sessionContext,
          projectId,
          manifests.map(({ path }) => path),
        ),
      onSettled: () => queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY] }),
    },
    queryClient,
  );
  const title = gettext("Apply this app");
  if (manifests.length === 0) {
    const hasManifests = detail.manifests.some(({ state }) => state === "applied");
    return (
      <Modal show title={title} onClose={onClose}>
        <p className="mb-0">
          {hasManifests
            ? gettext("Everything in your app is on the platform already, as it is here.")
            : gettext("There is nothing to apply yet. App Builder writes your app's parts once the design is agreed.")}
        </p>
      </Modal>
    );
  }
  if (applying.data) {
    return (
      <Modal show title={title} onClose={onClose}>
        <Results results={applying.data.results} />
      </Modal>
    );
  }
  const apply = () => {
    if (!applying.isPending) applying.mutate();
  };
  const missingSecrets = detail.secrets.filter(({ isSaved }) => !isSaved).length;
  return (
    <Modal show title={title} onOk={apply} onCancel={onClose}>
      <Question
        manifests={manifests}
        missingSecrets={missingSecrets}
        startedAt={applying.isPending ? applying.submittedAt : null}
      />
      {applying.isPending && (
        <p className="mt-3 mb-0" role="status">
          <span className="spinner-border spinner-border-sm" aria-hidden="true" /> {gettext("Applying…")}
        </p>
      )}
      {applying.error && (
        <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
          {applying.error.message}
        </div>
      )}
    </Modal>
  );
}
