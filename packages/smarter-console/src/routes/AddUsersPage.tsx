/**
 * /account/users/add: adding users to an account, for staff and superusers. It is a form for one user. A CSV file, or a
 * spreadsheet's cells, replace it with a column for each of their users. Check asks the api what adding each would do,
 * without saving anything; Add then adds those that can be. One that can't be shows why, and may be changed and checked
 * again. The api decides who may add whom, and never changes an existing user. See
 * smarter.apps.core.account.api.web.new_users.
 */
import { gettext, interpolate, ngettext, WorkbenchHelp } from "@smarter/common";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { BatchActions, CsvActions } from "@/components/Batch";
import { UserBar } from "@/components/EditorParts";
import { FormError } from "@/components/FormFields";
import { NewUserForm } from "@/components/NewUserForm";
import type {
  AdministeredAccount,
  ConsoleSession,
  NewUserAccount,
  NewUserResult,
  NewUsersOptions,
} from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { accountLabel } from "@/lib/administeredAccounts";
import { useBatchRows, useShowResults } from "@/lib/batch";
import { ACCOUNT_PARAMETER } from "@/lib/const";
import { browserLanguage } from "@/lib/language";
import {
  ADD_CHUNK_SIZE,
  duplicateRowIds,
  fetchNewUsersOptions,
  isBlank,
  isDone,
  isReady,
  makeRow,
  NEW_USERS_API_URL,
  parseNewUsers,
  postNewUsers,
  withUsernames,
  type NewUserRow,
} from "@/lib/newUsers";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { useConsoleSession } from "@/session/context";

const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/accounts-and-access/user-management.html#add-users-page";

/** A CSV file to start from: the header that names the columns. */
const TEMPLATE_URL = `data:text/csv;charset=utf-8,${encodeURIComponent("email,username,first_name,last_name,password,role,is_account_admin,is_test,send_password_email\r\n")}`;

interface AddUsersFormProps {
  session: ConsoleSession;
  options: NewUsersOptions;
  /** The account to start with. */
  firstAccount: NewUserAccount;
}

function AddUsersForm({ session, options, firstAccount }: AddUsersFormProps) {
  // what is in the Account box, and the account that it names, or null while the user types.
  const [accountText, setAccountText] = useState(accountLabel(firstAccount));
  const [account, setAccount] = useState<NewUserAccount | null>(firstAccount);
  const [language, setLanguage] = useState(() => browserLanguage(session.language.languages));
  const batch = useBatchRows<NewUserResult, NewUserRow>(() =>
    makeRow({ sendPasswordEmail: options.sendsPasswordEmail }),
  );
  const { card, showResults } = useShowResults();
  const { rows, busy } = batch;

  const readyRows = rows.filter(isReady);
  const doneCount = rows.filter(isDone).length;
  const refusedCount = rows.filter((row) => row.result?.status === "refused").length;
  const canCheck = account !== null && rows.some((row) => !isBlank(row) && !isDone(row));

  const addLabel =
    readyRows.length > 0
      ? interpolate(ngettext("Add %(count)s user", "Add %(count)s users", readyRows.length), {
          count: readyRows.length,
        })
      : null;
  const doneText =
    doneCount > 0
      ? interpolate(ngettext("%(count)s user is in the account.", "%(count)s users are in the account.", doneCount), {
          count: doneCount,
        })
      : "";

  const refusedText =
    refusedCount > 0
      ? interpolate(ngettext("%(count)s user needs a change.", "%(count)s users need a change.", refusedCount), {
          count: refusedCount,
        })
      : "";

  function changeAccount(text: string, chosen: AdministeredAccount | null) {
    setAccountText(text);
    setAccount(chosen);
    // the results were about the other account.
    batch.clearResults();
  }

  function importText(text: string) {
    batch.importRows(() => parseNewUsers(text, options.sendsPasswordEmail));
  }

  async function send(sent: NewUserRow[], dryRun: boolean) {
    const chunkSize = dryRun ? options.maxUsers : ADD_CHUNK_SIZE;
    if (!account) return;
    const choices = { accountNumber: account.accountNumber, language };
    await batch.run(() => postNewUsers(session.cookies, choices, sent, dryRun, chunkSize, batch.setResults));
  }

  async function check() {
    const duplicates = duplicateRowIds(withUsernames(rows));
    const checked = withUsernames(rows).map((row) => {
      if (isDone(row)) return row;
      if (!duplicates.has(row.id)) return { ...row, result: null };
      const message = gettext("Another user here has the same username or email address.");
      return { ...row, result: { status: "refused" as const, message } };
    });
    batch.setRows(checked);
    await send(
      checked.filter((row) => row.result === null),
      true,
    );
    showResults();
  }

  async function add() {
    await send(readyRows, false);
    showResults();
  }

  return (
    <div ref={card} className="card card-flush" style={{ scrollMarginTop: "6rem" }}>
      <div className="card-header">
        <h3 className="card-title fs-5 fw-bold">
          {rows.length > 1 ? interpolate(gettext("%(count)s users"), { count: rows.length }) : gettext("New user")}
        </h3>
        <CsvActions busy={busy} templateUrl={TEMPLATE_URL} templateName="smarter-users.csv" onFile={importText} />
      </div>
      <div className="card-body py-0">
        <FormError message={batch.error} />
        <NewUserForm
          rows={rows}
          options={options}
          languages={session.language.languages}
          busy={busy}
          accountText={accountText}
          account={account}
          onAccountChange={changeAccount}
          language={language}
          onLanguageChange={setLanguage}
          onChange={batch.changeRow}
          onRemove={batch.removeRow}
          onPasteCells={importText}
        />
      </div>
      <BatchActions
        busy={busy}
        canCheck={canCheck}
        addLabel={addLabel}
        doneText={doneText}
        refusedText={refusedText}
        onClear={batch.clear}
        onCheck={() => void check()}
        onAdd={() => void add()}
      />
    </div>
  );
}

function AddUsers({ session }: { session: ConsoleSession }) {
  const [searchParams] = useSearchParams();
  const linked = searchParams.get(ACCOUNT_PARAMETER) ?? "";
  const { data: options, error } = useQuery({
    queryKey: [NEW_USERS_API_URL, linked],
    queryFn: ({ signal }) => fetchNewUsersOptions(linked, signal),
  });
  if (error) return <FormError message={accountErrors(error).detail} />;
  if (!options) return <div role="status">{gettext("Loading...")}</div>;
  if (!options.account) {
    return <FormError message={gettext("You don't belong to an account that you can add users to.")} />;
  }
  return <AddUsersForm session={session} options={options} firstAccount={options.account} />;
}

export function AddUsersPage() {
  const { session } = useConsoleSession();
  if (!session) return null;
  if (!session.user?.isStaff && !session.user?.isSuperuser) return <NotFoundPage />;
  return (
    <section className="mt-5 mb-5">
      <WorkbenchHelp
        title={gettext("Add New User")}
        icon="ki-user"
        docsUrl={DOCS_URL}
        helpText={gettext(
          "Add people to an account, so that they can sign in and use its resources. Fill in the form to add one person, or open a CSV file to add a whole class at once. Check shows what adding each of them would do, without saving anything.",
        )}
      />
      <UserBar adding cookies={session.cookies} />
      <AddUsers session={session} />
    </section>
  );
}
