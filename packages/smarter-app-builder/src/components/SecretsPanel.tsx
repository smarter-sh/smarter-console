/**
 * The passwords and keys that the app needs, each with a form for its value. The value goes to Smarter, which saves it
 * encrypted: never into the conversation, to an LLM, or back to this page.
 */
import { gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { useMutation } from "@tanstack/react-query";
import { useId, useState, type FormEvent } from "react";

import type { AppSecretItem } from "../contract.gen";
import { PROJECTS_QUERY_KEY, saveSecret } from "../lib/api";

interface SecretsPanelProps {
  sessionContext: SessionContext;
  projectId: string;
  secrets: AppSecretItem[];
}

function SecretForm({
  sessionContext,
  projectId,
  secret,
}: Omit<SecretsPanelProps, "secrets"> & { secret: AppSecretItem }) {
  const queryClient = useSmarterQueryClient();
  const inputId = useId();
  const [value, setValue] = useState("");
  const saving = useMutation(
    {
      mutationFn: () => saveSecret(sessionContext, projectId, secret.name, value),
      onSuccess: async () => {
        setValue("");
        await queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY, "project", projectId] });
      },
    },
    queryClient,
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim() && !saving.isPending) saving.mutate();
  };
  return (
    <form className="mb-6" onSubmit={submit}>
      <label htmlFor={inputId} className="fw-bold">
        {secret.name}
      </label>
      {secret.isSaved && <span className="badge badge-light-success ms-2">{gettext("Saved")}</span>}
      <p className="mb-2">{secret.description}</p>
      <div className="d-flex gap-2">
        <input
          id={inputId}
          type="password"
          // a browser must neither fill in the person's own password, nor offer to remember this one.
          autoComplete="new-password"
          className="form-control form-control-sm"
          placeholder={secret.isSaved ? gettext("Enter a new value to replace it") : ""}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <button type="submit" className="btn btn-sm btn-primary" disabled={!value.trim() || saving.isPending}>
          {gettext("Save")}
        </button>
      </div>
      {saving.error && (
        <div className="alert alert-danger py-2 mt-2 mb-0" role="alert">
          {interpolate(gettext("It could not be saved: %(error)s"), { error: saving.error.message })}
        </div>
      )}
    </form>
  );
}

export function SecretsPanel({ sessionContext, projectId, secrets }: SecretsPanelProps) {
  return (
    <>
      <p>
        {gettext(
          "Your app needs these passwords or keys. Enter each one here, and never in the chat. Smarter saves it encrypted, and App Builder never sees it.",
        )}
      </p>
      {secrets.map((secret) => (
        <SecretForm key={secret.name} sessionContext={sessionContext} projectId={projectId} secret={secret} />
      ))}
    </>
  );
}
