/**
 * The development page of the CLI Activity page (`npm run dev`), against a Smarter dev server on port 9357, whose
 * session cookie it uses. In the web console, the console renders the package's component (src/index.ts) at
 * /dashboard/cli-activity.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { CliReports } from "./App";
import { sessionContext } from "./mocks/fixtures";

const rootEl = document.getElementById("smarter-cli-reports-root");
if (!rootEl) throw new Error("The CLI Activity page's root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <CliReports sessionContext={sessionContext} />
  </StrictMode>,
);
