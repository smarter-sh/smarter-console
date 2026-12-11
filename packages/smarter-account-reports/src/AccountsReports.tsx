/**
 * AccountsReports React Component
 *
 * The Accounts reports: the account summary (./components/AccountSummary), and, once an account is chosen, its detail
 * (./components/AccountDetail). The console's Reports page renders it for its Accounts subject, and keeps the chosen
 * account in its query string, by passing accountId and onSelectAccount; on its own, it keeps the choice itself.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - accountId (number | null, optional): The chosen account, whose detail is shown; null for the summary.
 * - onSelectAccount ((accountId: number | null) => void, optional): Chooses an account, or null to return to the
 *   summary.
 *
 * Usage:
 * <AccountsReports sessionContext={sessionContext} />
 */
import { type SessionContext } from "@smarter/common";
import { useState } from "react";

import { AccountDetail } from "./components/AccountDetail";
import { AccountSummary } from "./components/AccountSummary";

export interface AccountsReportsProps {
  sessionContext: SessionContext;
  accountId?: number | null;
  onSelectAccount?: (accountId: number | null) => void;
}

export function AccountsReports({ sessionContext, accountId, onSelectAccount }: AccountsReportsProps) {
  const [ownChoice, setOwnChoice] = useState<number | null>(null);
  const isControlled = onSelectAccount !== undefined;
  const chosen = isControlled ? (accountId ?? null) : ownChoice;
  const choose = isControlled ? onSelectAccount : setOwnChoice;
  if (chosen !== null) {
    return <AccountDetail sessionContext={sessionContext} accountId={chosen} onBack={() => choose(null)} />;
  }
  return <AccountSummary sessionContext={sessionContext} onSelectAccount={choose} />;
}

export default AccountsReports;
