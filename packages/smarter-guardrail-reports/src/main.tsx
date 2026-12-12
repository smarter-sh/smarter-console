/**
 * The development page of the Guardrails reports (`npm run dev`), against a Smarter dev server on port 9357, whose session
 * cookie it uses. In the web console, the console renders the package's component (src/index.ts) on its Reports page,
 * /dashboard/reports?kind=guardrails.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { GuardrailReports } from "./GuardrailReports";
import { sessionContext } from "./mocks/fixtures";

const rootEl = document.getElementById("smarter-guardrail-reports-root");
if (!rootEl) throw new Error("The Guardrails reports' root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <GuardrailReports sessionContext={sessionContext} />
  </StrictMode>,
);
