/**
 * CliReports React Component
 *
 * The web console's CLI Activity page: how the Smarter api is used through the cli, across every kind of resource.
 * Its Reports tab runs the cli's usage reports (./components/Reports), and its History tab lists the commands one by
 * one (./components/History). The console renders it at /dashboard/cli-activity, which the backend serves
 * (smarter.apps.backoffice.dashboard.views.cli_activity).
 *
 * Every signed-in user may open it: which commands they see is the backend's decision. An account's admins see their
 * account's, a superuser everyone's, and other users their own.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 *
 * Usage:
 * <CliReports sessionContext={sessionContext} />
 */
import { gettext, WorkbenchHelp, type SessionContext } from "@smarter/common";
import { useState } from "react";

import { History } from "./components/History";
import { Reports } from "./components/Reports";

export interface CliReportsProps {
  sessionContext: SessionContext;
}

/** The page's documentation. */
export const DOCS_URL =
  "https://docs.smarter.sh/smarter-platform/system-administration/costs-and-auditing/usage-reports.html";

const HELP_TEXT = gettext(
  "Every command that the Smarter cli sends is journaled: who sent it, with which API key, to which resource, and " +
    "whether it failed. Run a report of them over a range, or read them one by one in the History.",
);

type Tab = "reports" | "history";

const TABS: { key: Tab; label: string }[] = [
  { key: "reports", label: gettext("Reports") },
  { key: "history", label: gettext("History") },
];

export function CliReports({ sessionContext }: CliReportsProps) {
  const [tab, setTab] = useState<Tab>("reports");
  return (
    <section className="mt-5 mb-5 container" id="cli-reports">
      <WorkbenchHelp title={gettext("CLI Activity")} icon="ki-graph-up" docsUrl={DOCS_URL} helpText={HELP_TEXT} />
      <ul className="nav nav-tabs nav-line-tabs fs-6 mb-6" role="tablist">
        {TABS.map(({ key, label }) => (
          <li className="nav-item" key={key} role="presentation">
            <button
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`nav-link btn btn-link ${tab === key ? "active fw-bold" : ""}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
      {tab === "reports" && <Reports sessionContext={sessionContext} />}
      {tab === "history" && <History sessionContext={sessionContext} />}
    </section>
  );
}

export default CliReports;
