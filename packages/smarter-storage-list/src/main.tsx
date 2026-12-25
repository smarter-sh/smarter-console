/**
 * The development page of the storage lists (`npm run dev`), with the example session contexts of src/mocks/fixtures.ts.
 * They call the Django dev server's list apis, through vite.config.ts's proxy, as the signed-in user of localhost:9357.
 */
import { SmarterQueryProvider } from "@smarter/common";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { DatabaseList } from "./DatabaseList";
import { FileStoreList } from "./FileStoreList";
import { databaseSession, fileStoreSession } from "./mocks/fixtures";

const rootEl = document.getElementById("smarter-storage-list-root");
if (!rootEl) throw new Error("The storage lists' root element was not found.");

createRoot(rootEl).render(
  <StrictMode>
    <SmarterQueryProvider>
      <DatabaseList sessionContext={databaseSession} />
      <FileStoreList sessionContext={fileStoreSession} />
    </SmarterQueryProvider>
  </StrictMode>,
);
