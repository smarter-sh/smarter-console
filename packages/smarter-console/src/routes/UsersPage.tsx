/**
 * /account/users: a user's details, for staff and superusers. It opens the signed-in user, who can change themselves,
 * search for another user of the accounts that they administer, or go on to add a new one. The api decides who may
 * change whom. See smarter.apps.core.account.api.web.user_editor.
 */
import { gettext, WorkbenchHelp } from "@smarter/common";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router";

import { SaveActions, UserBar } from "@/components/EditorParts";
import { EditUserForm } from "@/components/EditUserForm";
import { FormError } from "@/components/FormFields";
import type { ConsoleSession, UserDetail } from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { ACCOUNT_PARAMETER, USER_PARAMETER } from "@/lib/const";
import { FIND_USERS_API_URL, saveUser, useEdits, USER_EDITOR_API_URL, userDetailQuery, userLabel } from "@/lib/editor";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { useConsoleSession } from "@/session/context";

const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/accounts-and-access/user-management.html#users-page";

interface UserEditorProps {
  session: ConsoleSession;
  detail: UserDetail;
  /** The query of the user. */
  queryKey: string[];
}

function UserEditor({ session, detail, queryKey }: UserEditorProps) {
  const queryClient = useQueryClient();
  const [, setSearchParams] = useSearchParams();
  const { refresh } = useConsoleSession();
  const { values, hasChanges, busy, error, isSaved, change, discard, save } = useEdits(detail.user);
  const { username, email, firstName, lastName } = detail.user;
  // every field is locked, even the ones that anybody may change of themselves.
  const isReadOnly = detail.lockedFields.includes("email");

  /** Whether a superuser is about to lose access, which only another superuser could give back. */
  const losesAccess =
    detail.isSelf &&
    detail.user.role === "superuser" &&
    (values.role !== "superuser" || (detail.user.isActive && !values.isActive));

  function confirmAndSave() {
    const question = gettext("You won't be able to undo this yourself: you are changing your own access. Save it?");
    if (losesAccess && !window.confirm(question)) return;
    void save(saveValues);
  }

  /** Shows the user after they were added to an account, or removed from one. */
  function showChanged(changed: UserDetail) {
    const accountNumber = changed.account?.accountNumber ?? "";
    const id = String(changed.id);
    queryClient.setQueryData(userDetailQuery(id, accountNumber).queryKey, changed);
    // the account is named, because the api's own choice, the newest, may be another one now.
    setSearchParams({ [USER_PARAMETER]: id, [ACCOUNT_PARAMETER]: accountNumber }, { replace: true });
    void queryClient.invalidateQueries({ queryKey: [USER_EDITOR_API_URL] });
    // the page's header names the signed-in user's account.
    if (changed.isSelf) void refresh();
  }

  async function saveValues() {
    const accountNumber = detail.account?.accountNumber ?? "";
    const saved = await saveUser(session.cookies, { id: detail.id, accountNumber, user: values });
    queryClient.setQueryData(queryKey, saved);
    // the user may be open in another account, or as the signed-in user, too.
    void queryClient.invalidateQueries({ queryKey: [USER_EDITOR_API_URL] });
    void queryClient.invalidateQueries({ queryKey: [FIND_USERS_API_URL] });
    // the page's header names the signed-in user.
    if (detail.isSelf) void refresh();
  }

  return (
    <div className="card card-flush">
      <div className="card-header">
        <h3 className="card-title fs-5 fw-bold gap-3">
          {userLabel({ name: `${firstName} ${lastName}`.trim(), username, email })}
          {detail.isSelf && <span className="badge badge-light-primary">{gettext("You")}</span>}
        </h3>
      </div>
      <div className="card-body py-0">
        {isReadOnly && (
          <div className="alert alert-warning" role="note">
            {gettext(
              "You can see this user, but not change them. Staff can change themselves, and ordinary users who are only in accounts that they belong to themselves. A superuser can change anyone.",
            )}
          </div>
        )}
        <EditUserForm
          cookies={session.cookies}
          detail={detail}
          values={values}
          languages={session.language.languages}
          busy={busy}
          hasChanges={hasChanges}
          onChange={change}
          onAccountChange={(accountNumber) =>
            setSearchParams({ [USER_PARAMETER]: String(detail.id), [ACCOUNT_PARAMETER]: accountNumber })
          }
          onAccountsChanged={showChanged}
        />
        <FormError message={error} />
      </div>
      {!isReadOnly && (
        <SaveActions
          busy={busy}
          hasChanges={hasChanges}
          isSaved={isSaved}
          onDiscard={discard}
          onSave={confirmAndSave}
        />
      )}
    </div>
  );
}

function User({ session }: { session: ConsoleSession }) {
  const [searchParams] = useSearchParams();
  const query = userDetailQuery(searchParams.get(USER_PARAMETER) ?? "", searchParams.get(ACCOUNT_PARAMETER) ?? "");
  const { data: detail, error } = useQuery(query);
  // a failure to refresh the user keeps the form, and what is in it.
  if (detail) {
    const key = `${detail.id} ${detail.account?.accountNumber}`;
    return <UserEditor key={key} session={session} detail={detail} queryKey={query.queryKey} />;
  }
  if (error) return <FormError message={accountErrors(error).detail} />;
  return <div role="status">{gettext("Loading...")}</div>;
}

export function UsersPage() {
  const { session } = useConsoleSession();
  if (!session) return null;
  if (!session.user?.isStaff && !session.user?.isSuperuser) return <NotFoundPage />;
  return (
    <section className="mt-5 mb-5">
      <WorkbenchHelp
        title={gettext("Users")}
        icon="ki-user"
        docsUrl={DOCS_URL}
        helpText={gettext(
          "The people who can sign in, and what each of them may do. The page opens your own user. Change it here, find someone else in the accounts that you administer, or add a new user.",
        )}
      />
      <UserBar cookies={session.cookies} />
      <User session={session} />
    </section>
  );
}
