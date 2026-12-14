/** The parts that the Account and Users pages share, and the pages that add them: the bar at the top, and Save. */
import { gettext } from "@smarter/common";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";

import { AccountPicker } from "@/components/AccountPicker";
import { SuggestionBox } from "@/components/SuggestionBox";
import type { ConsoleCookies } from "@/contract.gen";
import {
  ACCOUNT_PARAMETER,
  ACCOUNT_PATH,
  ADD_ACCOUNTS_PATH,
  ADD_USERS_PATH,
  USER_PARAMETER,
  USERS_PATH,
} from "@/lib/const";
import { administeredAccountsQuery } from "@/lib/administeredAccounts";
import { useFoundUsers, userLabel } from "@/lib/editor";

const BOX_CLASS = "form-control form-control-sm";

/** The bar at the top of a page: a search box, and a link, as a button. */
function TopBar({ search, children }: { search: ReactNode; children: ReactNode }) {
  return (
    <div className="card card-flush mb-5">
      <div className="card-body d-flex flex-wrap align-items-center gap-5 py-4">
        <i className="ki-outline ki-magnifier fs-3" aria-hidden="true" />
        <div className="flex-grow-1 mw-600px min-w-200px">{search}</div>
        <div className="ms-auto">{children}</div>
      </div>
    </div>
  );
}

function AddNewLink({ to, label }: { to: string; label: string }) {
  return (
    <Link className="btn btn-sm btn-primary" to={to}>
      <i className="ki-outline ki-plus fs-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

/** The bar of the account pages. Choosing an account opens it. */
export function AccountBar({ adding = false }: { adding?: boolean }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  // the first of the accounts that the user administers, which are enough to know whether there is another to find.
  const { data } = useQuery(administeredAccountsQuery("", false));
  const isOnlyAccount = data !== undefined && data.accounts.length < 2;
  return (
    <TopBar
      search={
        <AccountPicker
          className={BOX_CLASS}
          aria-label={gettext("Find an account")}
          placeholder={gettext("Find an account by its name or number")}
          title={isOnlyAccount ? gettext("There is no other account that you administer.") : undefined}
          disabled={isOnlyAccount}
          shown={text}
          asParent={false}
          onChange={(typed, account) => {
            setText(account ? "" : typed);
            if (account) void navigate(`${ACCOUNT_PATH}?${ACCOUNT_PARAMETER}=${account.accountNumber}`);
          }}
        />
      }
    >
      {adding ? (
        <Link className="btn btn-sm btn-light" to={ACCOUNT_PATH}>
          {gettext("Your account")}
        </Link>
      ) : (
        <AddNewLink to={ADD_ACCOUNTS_PATH} label={gettext("Add New Account")} />
      )}
    </TopBar>
  );
}

/** The bar of the user pages. Choosing a user opens them. */
export function UserBar({ cookies, adding = false }: { cookies: ConsoleCookies; adding?: boolean }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const query = useFoundUsers(cookies, text);
  const users = query.data?.users ?? [];

  function change(typed: string) {
    const user = users.find((candidate) => userLabel(candidate) === typed);
    setText(user ? "" : typed);
    if (user) void navigate(`${USERS_PATH}?${USER_PARAMETER}=${user.id}`);
  }

  return (
    <TopBar
      search={
        <SuggestionBox
          className={BOX_CLASS}
          aria-label={gettext("Find a user")}
          placeholder={gettext("Find a user by name, username or email address")}
          value={text}
          suggestions={users.map((user) => ({ value: userLabel(user) }))}
          error={query.error}
          onChange={change}
        />
      }
    >
      {adding ? (
        <Link className="btn btn-sm btn-light" to={USERS_PATH}>
          {gettext("Your user")}
        </Link>
      ) : (
        <AddNewLink to={ADD_USERS_PATH} label={gettext("Add New User")} />
      )}
    </TopBar>
  );
}

interface SaveActionsProps {
  busy: boolean;
  hasChanges: boolean;
  isSaved: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

export function SaveActions({ busy, hasChanges, isSaved, onDiscard, onSave }: SaveActionsProps) {
  return (
    <div className="card-footer d-flex flex-wrap align-items-center gap-3 py-5">
      <button type="button" className="btn btn-sm btn-light" disabled={busy || !hasChanges} onClick={onDiscard}>
        {gettext("Discard changes")}
      </button>
      <span role="status" className="ms-auto text-gray-700">
        {busy && gettext("Working...")}
        {!busy && hasChanges && gettext("Your changes aren't saved yet.")}
        {!busy && !hasChanges && isSaved && gettext("Saved.")}
      </span>
      <button type="button" className="btn btn-sm btn-primary" disabled={busy || !hasChanges} onClick={onSave}>
        {gettext("Save")}
      </button>
    </div>
  );
}
