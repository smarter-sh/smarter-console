/**
 * /account/add: creating accounts, for staff and superusers. It is a form for one account. A CSV file, or a
 * spreadsheet's cells, replace it with a column for each of their accounts. The user checks them, and then creates
 * those that can be. The api never changes an existing account, and decides which accounts may be put under which, and
 * share with which. See smarter.apps.core.account.api.web.new_accounts.
 */
import { gettext, interpolate, ngettext, WorkbenchHelp } from "@smarter/common";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { AccountForm } from "@/components/AccountForm";
import { BatchActions, CsvActions } from "@/components/Batch";
import { AccountBar } from "@/components/EditorParts";
import { FormError } from "@/components/FormFields";
import type { ConsoleSession, NewAccountResult, NewAccountsOptions } from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { ADMINISTERED_ACCOUNTS_API_URL } from "@/lib/administeredAccounts";
import { useBatchRows, useShowResults } from "@/lib/batch";
import {
  duplicateAccountIds,
  fetchNewAccountsOptions,
  isBlankAccount,
  makeAccountRow,
  NEW_ACCOUNTS_API_URL,
  parseNewAccounts,
  postNewAccounts,
  regionalDefaults,
  TEMPLATE_URL,
  type NewAccountRow,
} from "@/lib/newAccounts";
import { NEW_USERS_API_URL } from "@/lib/newUsers";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { useConsoleSession } from "@/session/context";

const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/accounts-and-access/account-management.html#add-accounts-page";

interface AddAccountsFormProps {
  session: ConsoleSession;
  options: NewAccountsOptions;
}

function AddAccountsForm({ session, options }: AddAccountsFormProps) {
  const queryClient = useQueryClient();
  const defaults = regionalDefaults(options);
  const batch = useBatchRows<NewAccountResult, NewAccountRow>(() => makeAccountRow(defaults));
  const { rows, busy } = batch;
  const { card, showResults } = useShowResults();

  const readyRows = rows.filter((row) => row.result?.status === "new");
  const createdCount = rows.filter((row) => row.result?.status === "created").length;
  const refusedCount = rows.filter((row) => row.result?.status === "refused").length;
  const canCheck = rows.some((row) => !isBlankAccount(row) && row.result?.status !== "created");
  const addLabel =
    readyRows.length > 0
      ? interpolate(ngettext("Create %(count)s account", "Create %(count)s accounts", readyRows.length), {
          count: readyRows.length,
        })
      : null;
  const doneText =
    createdCount > 0
      ? interpolate(ngettext("%(count)s account was created.", "%(count)s accounts were created.", createdCount), {
          count: createdCount,
        })
      : "";

  const refusedText =
    refusedCount > 0
      ? interpolate(ngettext("%(count)s account needs a change.", "%(count)s accounts need a change.", refusedCount), {
          count: refusedCount,
        })
      : "";

  /** Replaces the form with the accounts of a CSV file, or of a spreadsheet's cells. */
  function importText(text: string, separator?: string) {
    batch.importRows(() => parseNewAccounts(text, defaults, separator));
  }

  async function check() {
    const filled = rows.filter((row) => !isBlankAccount(row));
    const duplicates = duplicateAccountIds(filled);
    const checked = filled.map((row): NewAccountRow => {
      if (row.result?.status === "created") return row;
      if (!duplicates.has(row.id)) return { ...row, result: null };
      const message = gettext("Another account here has the same company name or account number.");
      return { ...row, result: { status: "refused", message, accountNumber: row.accountNumber } };
    });
    batch.setRows(checked);
    const unchecked = checked.filter((row) => row.result === null);
    let refused = checked.some((row) => row.result?.status === "refused");
    await batch.run(() =>
      postNewAccounts(session.cookies, unchecked, true, (results) => {
        batch.setResults(results);
        refused ||= [...results.values()].some((result) => result.status === "refused");
      }),
    );
    if (refused) showResults();
  }

  async function create() {
    await batch.run(() => postNewAccounts(session.cookies, readyRows, false, batch.setResults));
    showResults();
    // so that the Add New User page offers the new accounts.
    queryClient.removeQueries({ queryKey: [NEW_USERS_API_URL] });
    // and both pages suggest them.
    await queryClient.invalidateQueries({ queryKey: [ADMINISTERED_ACCOUNTS_API_URL] });
  }

  return (
    <div ref={card} className="card card-flush" style={{ scrollMarginTop: "6rem" }}>
      <div className="card-header">
        <h3 className="card-title fs-5 fw-bold">
          {rows.length > 1
            ? interpolate(gettext("%(count)s new accounts"), { count: rows.length })
            : gettext("New account")}
        </h3>
        <CsvActions
          busy={busy}
          templateUrl={TEMPLATE_URL}
          templateName="smarter-accounts.csv"
          onFile={(text) => importText(text)}
        />
      </div>
      <div className="card-body py-0">
        <FormError message={batch.error} />
        <AccountForm
          rows={rows}
          options={options}
          languages={session.language.languages}
          canAddTopLevel={Boolean(session.user?.isSuperuser)}
          busy={busy}
          onChange={batch.changeRow}
          onRemove={batch.removeRow}
          onPasteCells={(text) => importText(text, "\t")}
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
        onAdd={() => void create()}
      />
    </div>
  );
}

function AddAccounts({ session }: { session: ConsoleSession }) {
  const { data: options, error } = useQuery({
    queryKey: [NEW_ACCOUNTS_API_URL],
    queryFn: ({ signal }) => fetchNewAccountsOptions(signal),
  });
  // a failure to refresh the choices keeps the form, and what is in it.
  if (options) return <AddAccountsForm session={session} options={options} />;
  if (error) return <FormError message={accountErrors(error).detail} />;
  return <div role="status">{gettext("Loading...")}</div>;
}

export function AddAccountsPage() {
  const { session } = useConsoleSession();
  if (!session) return null;
  if (!session.user?.isStaff && !session.user?.isSuperuser) return <NotFoundPage />;
  const helpText = gettext(
    "An account is a group of people who work together, such as a company, a department, a class or a team. It owns its users' resources, and can share them with other accounts. Fill in the form to create one account, or open a CSV file to create several at once. Check shows whether each can be created, without saving anything.",
  );
  const adminText = gettext(
    "You become an administrator of each account that you create, so that you can add its users.",
  );
  return (
    <section className="mt-5 mb-5">
      <WorkbenchHelp
        title={gettext("Add New Account")}
        icon="ki-bank"
        docsUrl={DOCS_URL}
        helpText={session.user.isSuperuser ? helpText : `${helpText} ${adminText}`}
      />
      <AccountBar adding />
      <AddAccounts session={session} />
    </section>
  );
}
