/**
 * AccountReports React Component
 *
 * The Users reports: the user list, banded by account (./components/UsersReport), and, once a user is chosen, their
 * detail (./components/UserDetail). The console's Reports page renders it for its Users subject, and keeps the chosen
 * user in its query string, by passing userProfileId and onSelectUser; on its own, it keeps the choice itself.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - userProfileId (number | null, optional): The chosen user, whose detail is shown; null for the list.
 * - onSelectUser ((userProfileId: number | null) => void, optional): Chooses a user, or null to return to the list.
 *
 * Usage:
 * <AccountReports sessionContext={sessionContext} />
 */
import { type SessionContext } from "@smarter/common";
import { useState } from "react";

import { UserDetail } from "./components/UserDetail";
import { UsersReport } from "./components/UsersReport";

export interface AccountReportsProps {
  sessionContext: SessionContext;
  userProfileId?: number | null;
  onSelectUser?: (userProfileId: number | null) => void;
}

export function AccountReports({ sessionContext, userProfileId, onSelectUser }: AccountReportsProps) {
  const [ownChoice, setOwnChoice] = useState<number | null>(null);
  const isControlled = onSelectUser !== undefined;
  const chosen = isControlled ? (userProfileId ?? null) : ownChoice;
  const choose = isControlled ? onSelectUser : setOwnChoice;
  if (chosen !== null) {
    return <UserDetail sessionContext={sessionContext} userProfileId={chosen} onBack={() => choose(null)} />;
  }
  return <UsersReport sessionContext={sessionContext} onSelectUser={choose} />;
}

export default AccountReports;
