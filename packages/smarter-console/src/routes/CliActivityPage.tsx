/**
 * /dashboard/cli-activity: the cli's usage reports and history, @smarter/cli-reports' page, with a session context
 * from the console's session, made once per session. Every signed-in user may open it; which commands they see is
 * the api's decision. See smarter.apps.backoffice.dashboard.views.cli_activity.
 */
import { CliReports } from "@smarter/cli-reports";
import { useMemo } from "react";

import { djangoSessionContext } from "@/lib/djangoSession";
import { CLI_REPORTS_API_URL } from "@/lib/const";
import { useConsoleSession } from "@/session/context";

export function CliActivityPage() {
  const { session } = useConsoleSession();
  const sessionContext = useMemo(
    () => (session ? djangoSessionContext(session, CLI_REPORTS_API_URL) : null),
    [session],
  );
  if (!sessionContext) return null;
  return <CliReports sessionContext={sessionContext} />;
}
