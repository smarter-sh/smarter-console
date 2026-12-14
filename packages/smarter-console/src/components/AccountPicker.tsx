/**
 * AccountPicker React Component
 *
 * Chooses an account: a text box that suggests the accounts whose name or number matches what is typed, in the
 * browser's own autocomplete list (a datalist), as the reports' Account filter does. It suggests only accounts that the
 * user administers, which the api decides: see lib/administeredAccounts.
 *
 * Props:
 * - shown (string): The text in the box: the chosen account's accountLabel(), or what is typed so far.
 * - asParent (boolean): Whether it chooses a new account's parent, which is never the Smarter account.
 * - onChange ((text: string, account: AdministeredAccount | null) => void): Called on every keystroke, with the
 *   account once the text names one, e.g. when a suggestion is chosen.
 * - The other props are the input's own.
 *
 * Usage:
 * <AccountPicker id={id} shown={text} asParent={false} onChange={(text, account) => choose(text, account)} />
 */
import { useQueryClient } from "@tanstack/react-query";
import type { ComponentProps } from "react";

import { SuggestionBox } from "@/components/SuggestionBox";
import type { AdministeredAccount } from "@/contract.gen";
import { accountLabel, administeredAccountsQuery, useAccountSuggestions } from "@/lib/administeredAccounts";

interface AccountPickerProps extends Omit<
  ComponentProps<typeof SuggestionBox>,
  "onChange" | "value" | "suggestions" | "error"
> {
  shown: string;
  asParent: boolean;
  onChange: (text: string, account: AdministeredAccount | null) => void;
}

export function AccountPicker({ shown, asParent, onChange, ...inputProps }: AccountPickerProps) {
  const queryClient = useQueryClient();
  const query = useAccountSuggestions(shown, asParent);
  const accounts = query.data?.accounts ?? [];

  function change(text: string) {
    const account = accounts.find((candidate) => accountLabel(candidate) === text) ?? null;
    if (account) {
      // so that useParentAccount() knows it at once.
      const { queryKey } = administeredAccountsQuery(account.accountNumber, asParent);
      queryClient.setQueryData(queryKey, { accounts: [account] });
    }
    onChange(text, account);
  }

  return (
    <SuggestionBox
      {...inputProps}
      value={shown}
      suggestions={accounts.map((account) => ({ value: accountLabel(account) }))}
      error={query.error}
      onChange={change}
    />
  );
}
