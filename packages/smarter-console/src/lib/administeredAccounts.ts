/**
 * The accounts that the Add New User and Add New Account pages suggest as the user types. The api answers with those that the
 * user administers, a few at a time: the pages never receive a list of every account. See
 * smarter.apps.account.api.web.administered_accounts.
 */
import { useDebounced } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { AdministeredAccount, AdministeredAccounts, NewUserAccount } from "@/contract.gen";
import { ACCOUNT_API } from "@/lib/account";
import { getJson } from "@/lib/api";

export const ADMINISTERED_ACCOUNTS_API_URL = `${ACCOUNT_API}/administered-accounts/`;

const ACCOUNT_NUMBER = /^\d{4}-\d{4}-\d{4}$/;

/** An account, as the boxes show it: its name and its number. */
export function accountLabel(account: NewUserAccount): string {
  return `${account.name} (${account.accountNumber})`;
}

/** The text to search for, without the number that a suggestion which is being edited ends with. */
function searchText(text: string): string {
  return text.replace(/\s*\([\d-]*\)?$/, "").trim();
}

/** The query of the accounts that match some text: part of a name, or the start of a number. */
export function administeredAccountsQuery(text: string, asParent: boolean) {
  const params = new URLSearchParams({ q: text });
  if (asParent) params.set("asParent", "true");
  return {
    queryKey: [ADMINISTERED_ACCOUNTS_API_URL, asParent, text],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<AdministeredAccounts>(`${ADMINISTERED_ACCOUNTS_API_URL}?${params}`, signal),
  };
}

/**
 * The accounts to suggest for what is in a box, once the user pauses.
 *
 * @param text - The text in the box.
 * @param asParent - Whether it is for a new account's parent, which is never the Smarter account.
 */
export function useAccountSuggestions(text: string, asParent: boolean) {
  const search = useDebounced(searchText(text));
  return useQuery({ ...administeredAccountsQuery(search, asParent), placeholderData: keepPreviousData });
}

/** The account that may be a new one's parent and has this number, or null until it is known, or if there is none. */
export function useParentAccount(accountNumber: string): AdministeredAccount | null {
  const number = accountNumber.trim();
  const { data } = useQuery({ ...administeredAccountsQuery(number, true), enabled: ACCOUNT_NUMBER.test(number) });
  return data?.accounts.find((account) => account.accountNumber === number) ?? null;
}
