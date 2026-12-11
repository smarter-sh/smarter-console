/**
 * AccountFilter React Component
 *
 * The user list's Account filter: a text box, labelled "Account", that suggests the accounts whose company name
 * contains what the user has typed (GET /api/web/account/reports/accounts/), in the browser's own autocomplete list
 * (a datalist). It asks for suggestions FILTER_DELAY_MS after the last keystroke, not on every one.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - value (string): The text in the box.
 * - onChange ((value: string) => void): Called on every keystroke, and when a suggestion is chosen.
 *
 * Usage:
 * <AccountFilter sessionContext={sessionContext} value={account} onChange={setAccount} />
 */
import { gettext, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId } from "react";

import { ACCOUNT_CHOICES_QUERY_KEY, fetchAccountChoices } from "../lib/api";
import { useDebounced } from "../lib/useDebounced";

export interface AccountFilterProps {
  sessionContext: SessionContext;
  value: string;
  onChange: (value: string) => void;
}

export function AccountFilter({ sessionContext, value, onChange }: AccountFilterProps) {
  const inputId = useId();
  const listId = useId();
  const text = useDebounced(value.trim());
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [ACCOUNT_CHOICES_QUERY_KEY, text],
      queryFn: ({ signal }) => fetchAccountChoices(sessionContext, text, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  const accounts = query.data?.accounts ?? [];
  return (
    <div className="col-md-5">
      <label className="form-label" htmlFor={inputId}>
        {gettext("Account")}
      </label>
      <input
        id={inputId}
        type="search"
        className="form-control"
        list={listId}
        autoComplete="off"
        value={value}
        placeholder={gettext("Every account")}
        onChange={(event) => onChange(event.target.value)}
      />
      <datalist id={listId}>
        {accounts.map((account) => (
          <option key={account.accountId} value={account.companyName}>
            {account.accountNumber}
          </option>
        ))}
      </datalist>
      {query.isError && (
        <div className="form-text text-danger" role="alert">
          {query.error.message}
        </div>
      )}
    </div>
  );
}

export default AccountFilter;
