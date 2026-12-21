/**
 * The development page of the A/B test report (`npm run dev`), against a Smarter dev server on port 9357, whose
 * session cookie it uses. In the web console, the LLMClient list renders the package's component in an LLMClient's
 * A/B test tab.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ExperimentReport } from "./components/ExperimentReport";
import { LLMCLIENT_ID, sessionContext } from "./mocks/fixtures";

const rootEl = document.getElementById("smarter-experiment-reports-root");
if (!rootEl) throw new Error("The A/B test report's root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <ExperimentReport sessionContext={sessionContext} llmclientId={LLMCLIENT_ID} />
  </StrictMode>,
);
