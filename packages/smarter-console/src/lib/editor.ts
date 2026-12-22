/**
 * Changing an account or a user: the Account and Users pages' api calls, and the state of their forms. See
 * smarter.apps.core.account.api.web.account_editor and smarter.apps.core.account.api.web.user_editor.
 */
import { gettext, useDebounced } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useBlocker } from "react-router";

import type {
  AccountDetail,
  ChangeUserAccountRequest,
  ConsoleCookies,
  FindUsersRequest,
  FoundUser,
  FoundUsers,
  LeavingAccount,
  NewAccount,
  SaveUserRequest,
  SharedResourcesInUse,
  UserDetail,
} from "@/contract.gen";
import { ACCOUNT_API, accountErrors } from "@/lib/account";
import { getJson, postJson } from "@/lib/api";

export const ACCOUNT_EDITOR_API_URL = `${ACCOUNT_API}/account-editor/`;
export const SHARED_IN_USE_API_URL = `${ACCOUNT_API}/shared-in-use/`;
export const USER_EDITOR_API_URL = `${ACCOUNT_API}/user-editor/`;
export const USER_ACCOUNTS_API_URL = `${ACCOUNT_API}/user-accounts/`;
export const FIND_USERS_API_URL = `${ACCOUNT_API}/find-users/`;

/** A url with those of its parameters that have a value. */
function withParameters(url: string, parameters: Record<string, string>): string {
  const given = Object.entries(parameters).filter(([, value]) => value);
  return given.length > 0 ? `${url}?${new URLSearchParams(given)}` : url;
}

/** The query of an account to change: the one with this number, or the user's own if it is empty. */
export function accountDetailQuery(accountNumber: string) {
  return {
    queryKey: [ACCOUNT_EDITOR_API_URL, accountNumber],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<AccountDetail>(withParameters(ACCOUNT_EDITOR_API_URL, { account: accountNumber }), signal),
  };
}

/** The query of the shared resources that an account, and those under it, use now. */
export function sharedInUseQuery(accountNumber: string) {
  return {
    queryKey: [SHARED_IN_USE_API_URL, accountNumber],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<SharedResourcesInUse>(withParameters(SHARED_IN_USE_API_URL, { account: accountNumber }), signal),
  };
}

export function saveAccount(cookies: ConsoleCookies, account: NewAccount): Promise<AccountDetail> {
  return postJson<AccountDetail>(ACCOUNT_EDITOR_API_URL, account, cookies);
}

/**
 * The query of a user to change.
 *
 * @param id - The user's id, or empty for the signed-in user.
 * @param accountNumber - Which of their accounts to show, or empty.
 */
export function userDetailQuery(id: string, accountNumber: string) {
  return {
    queryKey: [USER_EDITOR_API_URL, id, accountNumber],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<UserDetail>(withParameters(USER_EDITOR_API_URL, { user: id, account: accountNumber }), signal),
  };
}

export function saveUser(cookies: ConsoleCookies, body: SaveUserRequest): Promise<UserDetail> {
  return postJson<UserDetail>(USER_EDITOR_API_URL, body, cookies);
}

/** The query of what removing a user from an account would delete, or why they can't be removed. */
export function leavingAccountQuery(id: number, accountNumber: string) {
  return {
    queryKey: [USER_ACCOUNTS_API_URL, id, accountNumber],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<LeavingAccount>(
        withParameters(USER_ACCOUNTS_API_URL, { user: String(id), account: accountNumber }),
        signal,
      ),
    // read again each time that the dialog opens.
    staleTime: 0,
  };
}

/** Adds a user to an account, or removes them from one. */
export function changeUserAccount(cookies: ConsoleCookies, body: ChangeUserAccountRequest): Promise<UserDetail> {
  return postJson<UserDetail>(USER_ACCOUNTS_API_URL, body, cookies);
}

/** A user, as the search box shows them, e.g. "Ada Lovelace (ada@example.com)". */
export function userLabel({ name, username, email }: Omit<FoundUser, "id">): string {
  return `${name || username} (${email || username})`;
}

/** The users whose name, username or email address matches what is in the search box, once the user pauses. */
export function useFoundUsers(cookies: ConsoleCookies, typed: string) {
  const text = useDebounced(typed.replaceAll(/[()]/g, "").trim());
  return useQuery({
    queryKey: [FIND_USERS_API_URL, text],
    queryFn: () => {
      const body: FindUsersRequest = { text };
      return postJson<FoundUsers>(FIND_USERS_API_URL, body, cookies);
    },
    placeholderData: keepPreviousData,
  });
}

/** Asks before leaving a page whose changes aren't saved, by any link, or by opening something else in it. */
export function useConfirmLeaving(hasChanges: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges &&
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(gettext("Your changes aren't saved. Leave without saving them?"))) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
}

/**
 * The state of a form that changes something.
 *
 * @param saved - Its values, as the api has them.
 * @returns The values in the form, whether any differs from the saved ones, and functions to change, discard and save
 * them.
 */
export function useEdits<Values extends object>(saved: Values) {
  // only what the user changed, so that the rest follows the api's.
  const [edits, setEdits] = useState<Partial<Values>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const values: Values = { ...saved, ...edits };
  const hasChanges = (Object.keys(edits) as (keyof Values)[]).some((name) => edits[name] !== saved[name]);
  useConfirmLeaving(hasChanges);

  return {
    values,
    hasChanges,
    busy,
    error,
    isSaved,

    change(changes: Partial<Values>) {
      setEdits((current) => ({ ...current, ...changes }));
      setIsSaved(false);
    },

    discard() {
      setEdits({});
      setError("");
    },

    /** Runs a request that saves the values, and shows its error if it fails. */
    async save(request: () => Promise<void>) {
      setBusy(true);
      setError("");
      try {
        await request();
        setEdits({});
        setIsSaved(true);
      } catch (e) {
        setError(accountErrors(e).detail);
      }
      setBusy(false);
    },
  };
}
