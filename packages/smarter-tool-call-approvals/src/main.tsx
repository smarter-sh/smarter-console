/**
 * The development page of the Approvals page (`npm run dev`), against a Smarter dev server on port 9357, whose
 * session cookie it uses. In the web console, the console renders the package's component (src/index.ts) at
 * /llm-tools/approvals.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ToolCallApprovals } from "./App";
import { sessionContext } from "./mocks/fixtures";

const rootEl = document.getElementById("smarter-tool-call-approvals-root");
if (!rootEl) throw new Error("The Approvals page's root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <ToolCallApprovals sessionContext={sessionContext} />
  </StrictMode>,
);
