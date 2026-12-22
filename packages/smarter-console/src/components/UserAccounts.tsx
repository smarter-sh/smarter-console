/**
 * UserAccounts React Component
 *
 * The accounts that a user belongs to, on the Users page: each with its name, its number and whether it is active, a
 * button that shows the user's settings there, and one that removes them from it. Below them is a box that adds the user
 * to another. Both are saved at once, not with the form: see smarter.apps.core.account.api.web.user_accounts.
 *
 * Removing a user from an account deletes what they own in it, so a dialog says first what that is, or why they can't be
 * removed.
 *
 * Props:
 * - cookies (ConsoleCookies): The session's cookies, for the CSRF token.
 * - detail (UserDetail): The user, as the api has them.
 * - busy (boolean): Whether the form is being saved, so that nothing may change.
 * - hasChanges (boolean): Whether the form has changes that aren't saved, which would be lost.
 * - onShow ((accountNumber: string) => void): Shows the user's settings in another of their accounts.
 * - onChanged ((detail: UserDetail) => void): Called with the user once they were added or removed.
 *
 * Usage: see EditUserForm.
 */
import { gettext, interpolate, Modal } from "@smarter/common";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { createPortal } from "react-dom";

import { AccountPicker } from "@/components/AccountPicker";
import { FormError } from "@/components/FormFields";
import type { ChangeUserAccountRequest, ConsoleCookies, UserAccount, UserDetail } from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { accountLabel } from "@/lib/administeredAccounts";
import { changeUserAccount, leavingAccountQuery } from "@/lib/editor";

export interface UserAccountsProps {
  cookies: ConsoleCookies;
  detail: UserDetail;
  busy: boolean;
  hasChanges: boolean;
  onShow: (accountNumber: string) => void;
  onChanged: (detail: UserDetail) => void;
}

interface RemoveDialogProps {
  userId: number;
  account: UserAccount;
  onCancel: () => void;
  /** Removes the user, and deletes what the dialog said that they own. */
  onRemove: (deleteOwned: boolean) => void;
}

/** Says what removing the user from an account deletes, and asks. */
function RemoveDialog({ userId, account, onCancel, onRemove }: RemoveDialogProps) {
  const { data, error, isFetching } = useQuery(leavingAccountQuery(userId, account.accountNumber));
  // never what an earlier dialog read: the user may have made something since.
  const leaving = isFetching ? undefined : data;
  const canRemove = leaving !== undefined && !error && !leaving.refusal;
  // at the document's root: the form's sticky cells would show through a dialog inside of it.
  return createPortal(
    <Modal
      show
      title={interpolate(gettext("Remove the user from %(account)s?"), { account: account.name })}
      onCancel={onCancel}
      onOk={canRemove ? () => onRemove(leaving.owned.length > 0) : undefined}
    >
      {isFetching && <div role="status">{gettext("Loading...")}</div>}
      {!isFetching && error && <FormError message={accountErrors(error).detail} />}
      {leaving?.refusal && <p className="mb-0">{leaving.refusal}</p>}
      {canRemove && leaving.owned.length === 0 && (
        <p className="mb-0">{gettext("They own nothing in this account. Their other accounts stay as they are.")}</p>
      )}
      {canRemove && leaving.owned.length > 0 && (
        <>
          <p>{gettext("Everything that they own in this account is deleted, and can't be restored:")}</p>
          <ul>
            {leaving.owned.map(({ name, count }) => (
              <li key={name}>
                {name}: {count}
              </li>
            ))}
          </ul>
          <p className="mb-0">{gettext("To keep it, cancel. Their other accounts stay as they are.")}</p>
        </>
      )}
    </Modal>,
    document.body,
  );
}

export function UserAccounts({ cookies, detail, busy, hasChanges, onShow, onChanged }: UserAccountsProps) {
  const [removing, setRemoving] = useState<UserAccount | null>(null);
  const [text, setText] = useState("");
  const [toAdd, setToAdd] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const shownNumber = detail.account?.accountNumber ?? "";
  const isDisabled = busy || isSaving || hasChanges;
  const canChange = detail.canAddAccounts || detail.canRemoveAccounts;

  async function change(action: ChangeUserAccountRequest["action"], accountNumber: string, deleteOwned: boolean) {
    setRemoving(null);
    setIsSaving(true);
    setError("");
    try {
      const body = { id: detail.id, accountNumber, action, deleteOwned, shownAccountNumber: shownNumber };
      const changed = await changeUserAccount(cookies, body);
      setText("");
      setToAdd("");
      onChanged(changed);
    } catch (e) {
      setError(accountErrors(e).detail);
    }
    setIsSaving(false);
  }

  return (
    <div>
      {detail.accounts.length === 0 && <p className="text-gray-700">{gettext("The user is in no account.")}</p>}
      <ul className="list-group mb-3" aria-label={gettext("The user's accounts")}>
        {detail.accounts.map((account) => {
          const isShown = account.accountNumber === shownNumber;
          return (
            <li key={account.accountNumber} className="list-group-item d-flex flex-wrap align-items-center gap-3">
              <div className="flex-grow-1 w-200px">
                <div className="fw-semibold text-gray-900">{account.name}</div>
                <div className="fs-7 text-gray-700">{account.accountNumber}</div>
              </div>
              {account.isActive ? (
                <span className="badge badge-light-success">{gettext("Active")}</span>
              ) : (
                <span className="badge badge-light-danger">{gettext("Inactive")}</span>
              )}
              {detail.accounts.length > 1 && (
                <button
                  type="button"
                  className="btn btn-sm btn-light"
                  aria-label={interpolate(gettext("Show the settings in %(account)s"), {
                    account: accountLabel(account),
                  })}
                  aria-pressed={isShown}
                  disabled={busy || isSaving || isShown}
                  onClick={() => onShow(account.accountNumber)}
                >
                  {isShown ? gettext("Shown below") : gettext("Show settings")}
                </button>
              )}
              {detail.canRemoveAccounts && (
                <button
                  type="button"
                  className="btn btn-sm btn-icon btn-light"
                  aria-label={interpolate(gettext("Remove from %(account)s"), { account: accountLabel(account) })}
                  disabled={isDisabled}
                  onClick={() => setRemoving(account)}
                >
                  <i className="ki-outline ki-trash" aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {detail.canAddAccounts && (
        <div className="d-flex align-items-start gap-3">
          <div className="flex-grow-1">
            <AccountPicker
              className="form-control form-control-sm"
              aria-label={gettext("Add to an account")}
              placeholder={gettext("Find an account by its name or number")}
              shown={text}
              purpose="addUsers"
              disabled={isDisabled}
              onChange={(typed, account) => {
                setText(typed);
                setToAdd(account?.accountNumber ?? "");
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={isDisabled || !toAdd}
            onClick={() => void change("add", toAdd, false)}
          >
            {gettext("Add to account")}
          </button>
        </div>
      )}
      {canChange && hasChanges && (
        <div className="fs-7 text-gray-700 mt-2">
          {gettext("Save or discard your changes before you add or remove an account.")}
        </div>
      )}
      <FormError message={error} />
      {removing && (
        <RemoveDialog
          userId={detail.id}
          account={removing}
          onCancel={() => setRemoving(null)}
          onRemove={(deleteOwned) => void change("remove", removing.accountNumber, deleteOwned)}
        />
      )}
    </div>
  );
}
