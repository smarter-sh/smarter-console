/**
 * What Commit, Push and Pull do, in plain words. They work on the copy of the app that is on the person's computer, where
 * their git and their GitHub account are (ADR-052), so they need a connected folder. git asks for
 * nothing here: it uses the name and the GitHub account that it has on that computer.
 */
import { gettext, Modal, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";

import type { AppFolder, AppGitRequest, AppProjectDetail } from "../contract.gen";
import { PROJECTS_QUERY_KEY, runGit } from "../lib/api";

export type GitCommand = AppGitRequest["command"];

/** The longest note of a commit: the backend's limit. */
const MAXIMUM_MESSAGE_LENGTH = 1000;

function explanation(command: GitCommand): { title: string; text: string } {
  if (command === "commit") {
    return {
      title: gettext("Commit"),
      text: gettext(
        "A commit saves a version of your app's files in git, with a note that says what changed and why. You can always go back to it.",
      ),
    };
  }
  if (command === "push") {
    return {
      title: gettext("Push"),
      text: gettext(
        "A push sends your commits to GitHub, so that they are safe there, and your colleagues can see them.",
      ),
    };
  }
  return {
    title: gettext("Pull"),
    text: gettext("A pull gets the commits that are on GitHub and not yet on your computer, e.g. a colleague's."),
  };
}

export interface GitDialogProps {
  sessionContext: SessionContext;
  detail: AppProjectDetail;
  command: GitCommand;
  onClose: () => void;
  /** Opens the page that connects a folder instead. */
  onConnect: () => void;
}

/** The files that a commit saves, as git lists them. */
function Changes({ changes }: { changes: AppFolder["changes"] }) {
  if (changes.length === 0) {
    return <p className="mb-0">{gettext("Nothing changed since the last commit.")}</p>;
  }
  return (
    <ul className="smarter-app-builder-changes" aria-label={gettext("Changed files")}>
      {changes.map(({ path, code }) => (
        <li key={path}>
          <code>{code}</code> {path}
        </li>
      ))}
    </ul>
  );
}

export function GitDialog({ sessionContext, detail, command, onClose, onConnect }: GitDialogProps) {
  const queryClient = useSmarterQueryClient();
  const messageId = useId();
  const [message, setMessage] = useState("");
  const { project, folder } = detail;
  const { title, text } = explanation(command);
  const running = useMutation(
    {
      mutationFn: () => runGit(sessionContext, project.id, { command, message: message.trim() }),
      onSettled: () => queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY, "project", project.id] }),
    },
    queryClient,
  );
  if (running.data) {
    const { succeeded, message: problem, output } = running.data;
    return (
      <Modal show title={title} onClose={onClose} size="lg">
        <p role="status">{succeeded ? gettext("Done.") : problem}</p>
        {output && <pre className="smarter-app-builder-output">{output}</pre>}
        {!succeeded && (
          <p className="mb-0">{gettext("Tell App Builder in the chat, and it will help you to put this right.")}</p>
        )}
      </Modal>
    );
  }
  if (!folder.isConnected) {
    return (
      <Modal show title={title} onClose={onClose}>
        <p>{text}</p>
        <p>
          {gettext(
            "This command works on the copy of your app that is on your own computer, so connect a folder there first.",
          )}
        </p>
        <button type="button" className="btn btn-primary" onClick={onConnect}>
          {gettext("Connect a folder")}
        </button>
      </Modal>
    );
  }
  const isCommit = command === "commit";
  const canRun = !isCommit || (message.trim() !== "" && folder.changes.length > 0);
  const run = () => {
    if (canRun && !running.isPending) running.mutate();
  };
  return (
    <Modal show title={title} onOk={run} onCancel={onClose}>
      <p>{text}</p>
      {isCommit && (
        <>
          <label htmlFor={messageId} className="form-label">
            {gettext("What did you change, and why?")}
          </label>
          <textarea
            id={messageId}
            className="form-control mb-3"
            rows={3}
            value={message}
            maxLength={MAXIMUM_MESSAGE_LENGTH}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Changes changes={folder.changes} />
        </>
      )}
      {running.isPending && (
        <p className="mt-3 mb-0" role="status">
          <span className="spinner-border spinner-border-sm" aria-hidden="true" />{" "}
          {gettext("Running git on your computer…")}
        </p>
      )}
      {running.error && (
        <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
          {running.error.message}
        </div>
      )}
    </Modal>
  );
}
