/**
 * The development page of the Interview reports (`npm run dev`), against a Smarter dev server on port 9357, whose
 * session cookie it uses. In the web console, the Interview list renders the package's component in an Interview's
 * Reports tab.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { InterviewReport } from "./components/InterviewReport";
import { INTERVIEW_ID, sessionContext } from "./mocks/fixtures";

const rootEl = document.getElementById("smarter-interview-reports-root");
if (!rootEl) throw new Error("The Interview reports' root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <InterviewReport sessionContext={sessionContext} interviewId={INTERVIEW_ID} />
  </StrictMode>,
);
