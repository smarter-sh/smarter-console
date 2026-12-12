/**
 * ClassPicker React Component
 *
 * Chooses the account that the Class progress report reads as a class, for a superuser: a text box that suggests the
 * accounts whose company name contains what is typed, each with its number, since two may share a name. Choosing a
 * suggestion chooses its account; leaving the box with anything else returns to the class that is shown.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - shown (string): The name of the class that is shown.
 * - onChoose ((accountId: number) => void): Chooses an account.
 *
 * Usage:
 * <ClassPicker sessionContext={sessionContext} shown={report.companyName} onChoose={setAccount} />
 */
import { gettext, type SessionContext } from "@smarter/common";
import { useId, useState } from "react";

import type { AccountChoice } from "../contract.gen";
import { useAccountChoices } from "../lib/useAccountChoices";

export interface ClassPickerProps {
  sessionContext: SessionContext;
  shown: string;
  onChoose: (accountId: number) => void;
}

/** A suggestion's text: the account's name and number. */
function choiceLabel(account: AccountChoice): string {
  return `${account.companyName} (${account.accountNumber})`;
}

export function ClassPicker({ sessionContext, shown, onChoose }: ClassPickerProps) {
  const inputId = useId();
  const listId = useId();
  // what is typed, or null while nothing is, when the box names the class that is shown.
  const [typed, setTyped] = useState<string | null>(null);
  const query = useAccountChoices(sessionContext, typed ?? "");
  const accounts = query.data?.accounts ?? [];

  function change(value: string) {
    const account = accounts.find((candidate) => choiceLabel(candidate) === value);
    if (account) {
      setTyped(null);
      onChoose(account.accountId);
    } else {
      setTyped(value);
    }
  }

  return (
    <div className="col-md-5">
      <label className="form-label" htmlFor={inputId}>
        {gettext("Class")}
      </label>
      <input
        id={inputId}
        type="search"
        className="form-control"
        list={listId}
        autoComplete="off"
        value={typed ?? shown}
        placeholder={gettext("An account's name")}
        onChange={(event) => change(event.target.value)}
        onBlur={() => setTyped(null)}
      />
      <datalist id={listId}>
        {accounts.map((account) => (
          <option key={account.accountId} value={choiceLabel(account)}>
            {account.companyName}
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

export default ClassPicker;
