/** The dialogs of an app's commands: rename it, forget its conversation, and delete it. */
import { gettext, interpolate, Modal, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";

import type { AppProjectItem } from "../contract.gen";
import { deleteProject, forgetSession, MAXIMUM_NAME_LENGTH, PROJECTS_QUERY_KEY, renameProject } from "../lib/api";

interface DialogProps {
  sessionContext: SessionContext;
  project: AppProjectItem;
  /** Closes the dialog. */
  onCancel: () => void;
}

/** The server's message, when it refuses. */
function DialogError({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
      {error.message}
    </div>
  );
}

/** Asks for the app's new name. */
export function RenameDialog({ sessionContext, project, onCancel }: DialogProps) {
  const queryClient = useSmarterQueryClient();
  const inputId = useId();
  const [name, setName] = useState(project.name);
  const renaming = useMutation(
    {
      mutationFn: () => renameProject(sessionContext, project.id, name.trim()),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY] });
        onCancel();
      },
    },
    queryClient,
  );
  const save = () => {
    if (name.trim() && !renaming.isPending) renaming.mutate();
  };
  return (
    <Modal show title={gettext("Rename this app")} onOk={save} onCancel={onCancel}>
      <label htmlFor={inputId} className="form-label">
        {gettext("Name")}
      </label>
      <input
        id={inputId}
        type="text"
        className="form-control"
        value={name}
        maxLength={MAXIMUM_NAME_LENGTH}
        onChange={(event) => setName(event.target.value)}
      />
      <DialogError error={renaming.error} />
    </Modal>
  );
}

/** Asks whether to delete the app, and says what goes with it. */
export function DeleteDialog({
  sessionContext,
  project,
  onCancel,
  onDeleted,
}: DialogProps & { onDeleted: () => void }) {
  const queryClient = useSmarterQueryClient();
  const deletion = useMutation(
    {
      mutationFn: () => deleteProject(sessionContext, project.id),
      onSuccess: () => {
        queryClient.removeQueries({ queryKey: [PROJECTS_QUERY_KEY, "project", project.id] });
        void queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY, "list"] });
        onDeleted();
      },
    },
    queryClient,
  );
  const remove = () => {
    if (!deletion.isPending) deletion.mutate();
  };
  return (
    <Modal show title={gettext("Delete this app?")} onOk={remove} onCancel={onCancel}>
      <p className="mb-0">
        {interpolate(
          gettext(
            "%(name)s, its conversation, its files, its design, and its requirements and decisions are deleted for good.",
          ),
          { name: project.name },
        )}
      </p>
      <DialogError error={deletion.error} />
    </Modal>
  );
}

/** Asks whether to delete the conversation, and says what is kept. */
export function ForgetDialog({ sessionContext, project, onCancel }: DialogProps) {
  const queryClient = useSmarterQueryClient();
  const forgetting = useMutation(
    {
      mutationFn: () => forgetSession(sessionContext, project.id),
      onSuccess: async () => {
        // the project comes back with a new session, for which the page starts a new chat.
        await queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY, "project", project.id] });
        onCancel();
      },
    },
    queryClient,
  );
  const forget = () => {
    if (!forgetting.isPending) forgetting.mutate();
  };
  return (
    <Modal show title={gettext("Forget this conversation?")} onOk={forget} onCancel={onCancel}>
      <p>
        {gettext(
          "Everything that you and App Builder said in this session is deleted for good, with the notes that it made, and a new one starts.",
        )}
      </p>
      <p>{gettext("The app stays as it is: its files, its design, its requirements and decisions.")}</p>
      <p className="mb-0">
        {gettext("The platform's audit journal keeps its own record, which only administrators read.")}
      </p>
      <DialogError error={forgetting.error} />
    </Modal>
  );
}
