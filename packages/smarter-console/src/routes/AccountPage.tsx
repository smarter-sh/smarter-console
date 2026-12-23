/**
 * /account: an account's details, for staff and superusers. It opens the account that the console acts as, which the
 * user can search for another that they may open, or go on to add a new one. The api decides what they may change: staff
 * never their own account. See smarter.apps.core.account.api.web.account_editor.
 */
import { gettext, WorkbenchHelp } from "@smarter/common";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";

import { AccountForm } from "@/components/AccountForm";
import { AccountBar, SaveActions } from "@/components/EditorParts";
import { FormError } from "@/components/FormFields";
import { SharedInUse } from "@/components/SharedInUse";
import type { AccountDetail, ConsoleSession, NewAccountsOptions } from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { accountLabel, ADMINISTERED_ACCOUNTS_API_URL } from "@/lib/administeredAccounts";
import { ACCOUNT_PARAMETER, ADD_USERS_PATH } from "@/lib/const";
import { ACCOUNT_EDITOR_API_URL, accountDetailQuery, saveAccount, useEdits } from "@/lib/editor";
import { fetchNewAccountsOptions, NEW_ACCOUNTS_API_URL } from "@/lib/newAccounts";
import { NEW_USERS_API_URL } from "@/lib/newUsers";
import { SHARING_MAP_API_URL } from "@/lib/sharingMap";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { useConsoleSession } from "@/session/context";

const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/accounts-and-access/account-management.html#account-page";

interface AccountEditorProps {
  session: ConsoleSession;
  detail: AccountDetail;
  options: NewAccountsOptions;
  /** The number in the page's url, or empty. */
  linked: string;
}

function AccountEditor({ session, detail, options, linked }: AccountEditorProps) {
  const queryClient = useQueryClient();
  const { refresh } = useConsoleSession();
  const { values, hasChanges, busy, error, isSaved, change, discard, save } = useEdits(detail.account);
  const { accountNumber, companyName: name } = detail.account;
  const isReadOnly = Object.keys(detail.account).every((field) => detail.lockedFields.includes(field));
  const stopsSharing = detail.account.useSharedResources && !values.useSharedResources;

  async function saveValues() {
    const saved = await saveAccount(session.cookies, values);
    queryClient.setQueryData(accountDetailQuery(linked).queryKey, saved);
    // the account may be open under its number as well as as the user's own, and other pages name it.
    void queryClient.invalidateQueries({ queryKey: [ACCOUNT_EDITOR_API_URL] });
    void queryClient.invalidateQueries({ queryKey: [ADMINISTERED_ACCOUNTS_API_URL] });
    void queryClient.invalidateQueries({ queryKey: [SHARING_MAP_API_URL] });
    queryClient.removeQueries({ queryKey: [NEW_USERS_API_URL] });
    void refresh();
  }

  return (
    <div className="card card-flush">
      <div className="card-header">
        <h3 className="card-title fs-5 fw-bold">{accountLabel({ name, accountNumber })}</h3>
        {detail.canAddUsers && (
          <div className="card-toolbar">
            <Link className="btn btn-sm btn-light" to={`${ADD_USERS_PATH}?${ACCOUNT_PARAMETER}=${accountNumber}`}>
              {gettext("Add its users")}
            </Link>
          </div>
        )}
      </div>
      <div className="card-body py-0">
        {detail.note && (
          <div className="notice d-flex align-items-center gap-3 bg-light-primary rounded p-4 mb-5">
            <i className="ki-outline ki-information-5 fs-2 text-primary" aria-hidden="true" />
            <div className="text-gray-800">{detail.note}</div>
          </div>
        )}
        <AccountForm
          rows={[{ ...values, id: accountNumber, result: null }]}
          options={options}
          languages={session.language.languages}
          editing={detail}
          canAddTopLevel={Boolean(session.user?.isSuperuser)}
          busy={busy}
          onChange={(_id, changes) => change(changes)}
        />
        {stopsSharing && <SharedInUse accountNumber={accountNumber} />}
        <FormError message={error} />
      </div>
      {!isReadOnly && (
        <SaveActions
          busy={busy}
          hasChanges={hasChanges}
          isSaved={isSaved}
          onDiscard={discard}
          onSave={() => void save(saveValues)}
        />
      )}
    </div>
  );
}

function Account({ session }: { session: ConsoleSession }) {
  const [searchParams] = useSearchParams();
  const linked = searchParams.get(ACCOUNT_PARAMETER) ?? "";
  const { data: detail, error } = useQuery(accountDetailQuery(linked));
  const { data: options, error: optionsError } = useQuery({
    queryKey: [NEW_ACCOUNTS_API_URL],
    queryFn: ({ signal }) => fetchNewAccountsOptions(signal),
  });
  // a failure to refresh either keeps the form, and what is in it.
  if (detail && options) {
    const key = detail.account.accountNumber;
    return <AccountEditor key={key} session={session} detail={detail} options={options} linked={linked} />;
  }
  const failure = error ?? optionsError;
  if (failure) return <FormError message={accountErrors(failure).detail} />;
  return <div role="status">{gettext("Loading...")}</div>;
}

export function AccountPage() {
  const { session } = useConsoleSession();
  if (!session) return null;
  if (!session.user?.isStaff && !session.user?.isSuperuser) return <NotFoundPage />;
  return (
    <section className="mt-5 mb-5">
      <WorkbenchHelp
        title={gettext("Account")}
        icon="ki-bank"
        docsUrl={DOCS_URL}
        helpText={gettext(
          "An account is a group of people who work together, such as a company, a department, a class or a team. It owns its users' resources, and can share them with other accounts. The page opens your own account. Find another one here, or add a new one. Staff can change the accounts under their own, but not their own.",
        )}
      />
      <AccountBar />
      <Account session={session} />
    </section>
  );
}
