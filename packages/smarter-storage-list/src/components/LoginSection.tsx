/**
 * The owner's own login to their database, for a client such as MySQL Workbench or DBeaver. It is fetched only when they
 * ask for it, and forgotten when the detail closes, so that a password isn't on the screen, or in the page, by default.
 */
import {
  CopyButton,
  DetailField,
  DetailSection,
  gettext,
  type SessionContext,
  useSmarterQueryClient,
} from "@smarter/common";
import { useMutation } from "@tanstack/react-query";

import type { DatabaseLogin } from "../contract.gen";
import { fetchLogin } from "../lib/api";
import type { Database } from "../lib/Types";

/** The login's fields. */
function LoginFields({ login }: { login: DatabaseLogin }) {
  return (
    <>
      <DetailField label={gettext("Server")} value={login.hostname} type="code" />
      <DetailField label={gettext("Port")} value={String(login.port)} type="code" />
      <DetailField label={gettext("Database")} value={login.database} type="code" />
      <DetailField label={gettext("Username")} value={login.username} type="code" />
      <DetailField label={gettext("Password")} wide>
        <code className="smarter-detail-code me-3">{login.password}</code>
        <CopyButton text={login.password} label={gettext("Copy the password")} />
      </DetailField>
    </>
  );
}

export function LoginSection({ sessionContext, database }: { sessionContext: SessionContext; database: Database }) {
  const login = useMutation(
    // nothing keeps the password once the section is gone.
    { mutationFn: () => fetchLogin(sessionContext, database.id), gcTime: 0 },
    useSmarterQueryClient(),
  );
  return (
    <DetailSection title={gettext("Your login")} icon="key">
      {login.data ? (
        <LoginFields login={login.data} />
      ) : (
        <DetailField label={gettext("Open the database with your own tools")} wide>
          <p className="mb-3">
            {gettext(
              "This login may do anything in this one database. Use it with a program such as MySQL Workbench or DBeaver. No AI ever sees its password.",
            )}
          </p>
          <button
            type="button"
            className="btn btn-sm btn-light-primary"
            disabled={login.isPending}
            onClick={() => login.mutate()}
          >
            {gettext("Show my login")}
          </button>
          {login.error && (
            <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
              {login.error.message}
            </div>
          )}
        </DetailField>
      )}
    </DetailSection>
  );
}
