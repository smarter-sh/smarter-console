/**
 * The development page of App Builder (`npm run dev`), against a Smarter dev server on port 9357, whose session cookie
 * it uses. In the web console, the console renders the package's components (src/index.ts) at /app-builder.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { DevelopmentPage } from "./DevelopmentPage";

const rootEl = document.getElementById("smarter-app-builder-root");
if (!rootEl) throw new Error("App Builder's root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <DevelopmentPage />
  </StrictMode>,
);
