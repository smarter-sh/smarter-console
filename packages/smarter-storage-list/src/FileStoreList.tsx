/** The web console's File Stores page: your own, and those shared with you. */
import {
  gettext,
  TabbedListView,
  WorkbenchHelp,
  type ListViewBaseProps,
  type SessionContext,
  type TabbedViewContext,
} from "@smarter/common";

import { FileStoreDetail } from "./components/FileStoreDetail";
import { FileStoreToolbar } from "./components/FileStoreToolbar";
import { StoredDataTable } from "./components/StoredDataTable";
import type { FileStore } from "./lib/Types";

function ListView(props: ListViewBaseProps<FileStore, SessionContext>) {
  return <StoredDataTable {...props} Toolbar={FileStoreToolbar} />;
}

const context: TabbedViewContext<FileStore> = {
  objectType: {} as FileStore,
  objectTypeName: "file store",
  tabs: [
    { key: "owned", label: gettext("Your File Stores") },

    { key: "shared", label: gettext("Shared File Stores") },
  ],
  ListView,
  DetailView: FileStoreDetail,
};

export function FileStoreList({ sessionContext }: { sessionContext: SessionContext }) {
  return (
    <section className="mt-5 mb-5" id="file-store-list">
      <WorkbenchHelp
        title={gettext("File Stores")}
        icon="ki-folder"
        docsUrl="https://docs.smarter.sh/smarter-resources/smarter-file-store.html"
        helpText={gettext(
          "A FileStore is a private folder for the text files that an app makes, such as notes and reports. Smarter creates it, and deletes its files when its manifest says so.",
        )}
      />
      <TabbedListView sessionContext={sessionContext} tabbedListViewContext={context} />
    </section>
  );
}
