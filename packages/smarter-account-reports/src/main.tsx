/**
 * The development page of the Users reports (`npm run dev`), against a Smarter dev server on port 9357, whose session
 * cookie it uses. In the web console, the console renders the package's component (src/index.ts) on its Reports page,
 * /dashboard/reports?kind=users.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { AccountReports } from "./App";
import { sessionContext } from "./mocks/fixtures";

const rootEl = document.getElementById("smarter-account-reports-root");
if (!rootEl) throw new Error("The Users reports' root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <AccountReports sessionContext={sessionContext} />
  </StrictMode>,
);
