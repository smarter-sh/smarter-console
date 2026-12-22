/**
 * The accounts that the Add New User and Add New Account pages suggest as the user types. The api answers with those that the
 * user administers, a few at a time: the pages never receive a list of every account. See
 * smarter.apps.core.account.api.web.administered_accounts.
 */
import { useDebounced } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { AdministeredAccount, AdministeredAccounts, NewUserAccount } from "@/contract.gen";
import { ACCOUNT_API } from "@/lib/account";
import { getJson } from "@/lib/api";

export const ADMINISTERED_ACCOUNTS_API_URL = `${ACCOUNT_API}/administered-accounts/`;

/**
 * What an account is chosen for, which decides the ones that are suggested: those whose users the user administers, those
 * that may be a new account's parent, which the Smarter account never is, or those that the Account page opens, with the
 * ones under the user's own.
 */
export type AccountPurpose = "addUsers" | "parent" | "open";

/** The api's parameter for each purpose, if it has one. */
const PURPOSE_PARAMETERS: Partial<Record<AccountPurpose, string>> = { parent: "asParent", open: "toOpen" };

/** What an account number looks like. */
export const ACCOUNT_NUMBER = /^\d{4}-\d{4}-\d{4}$/;

/** An account, as the boxes show it: its name and its number. */
export function accountLabel(account: NewUserAccount): string {
  return `${account.name} (${account.accountNumber})`;
}

/** The text to search for, without the number that a suggestion which is being edited ends with. */
function searchText(text: string): string {
  return text.replace(/\s*\([\d-]*\)?$/, "").trim();
}

/** The query of the accounts that match some text: part of a name, or the start of a number. */
export function administeredAccountsQuery(text: string, purpose: AccountPurpose) {
  const params = new URLSearchParams({ q: text });
  const parameter = PURPOSE_PARAMETERS[purpose];
  if (parameter) params.set(parameter, "true");
  return {
    queryKey: [ADMINISTERED_ACCOUNTS_API_URL, purpose, text],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<AdministeredAccounts>(`${ADMINISTERED_ACCOUNTS_API_URL}?${params}`, signal),
  };
}

/**
 * The accounts to suggest for what is in a box, once the user pauses.
 *
 * @param text - The text in the box.
 * @param purpose - What the account is chosen for.
 */
export function useAccountSuggestions(text: string, purpose: AccountPurpose) {
  const search = useDebounced(searchText(text));
  return useQuery({ ...administeredAccountsQuery(search, purpose), placeholderData: keepPreviousData });
}

/** The account that may be a new one's parent and has this number, or null until it is known, or if there is none. */
export function useParentAccount(accountNumber: string): AdministeredAccount | null {
  const number = accountNumber.trim();
  const { data } = useQuery({ ...administeredAccountsQuery(number, "parent"), enabled: ACCOUNT_NUMBER.test(number) });
  return data?.accounts.find((account) => account.accountNumber === number) ?? null;
}
