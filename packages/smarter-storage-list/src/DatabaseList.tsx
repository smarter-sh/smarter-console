/** The web console's Databases page: your own, and those shared with you. */
import {
  gettext,
  TabbedListView,
  WorkbenchHelp,
  type ListViewBaseProps,
  type SessionContext,
  type TabbedViewContext,
} from "@smarter/common";

import { DatabaseDetail, OwnedDatabaseDetail } from "./components/DatabaseDetail";
import { DatabaseToolbar } from "./components/DatabaseToolbar";
import { ScriptsTab } from "./components/ScriptsTab";
import { StoredDataTable } from "./components/StoredDataTable";
import type { Database } from "./lib/Types";

function ListView(props: ListViewBaseProps<Database, SessionContext>) {
  return <StoredDataTable {...props} Toolbar={DatabaseToolbar} />;
}

const context: TabbedViewContext<Database> = {
  objectType: {} as Database,
  objectTypeName: "database",
  tabs: [
    { key: "owned", label: gettext("Your Databases") },
    // a tab with a detail of its own has none of the detailTabs below, which are the owner's.
    { key: "shared", label: gettext("Shared Databases"), DetailView: DatabaseDetail },
  ],
  ListView,
  DetailView: OwnedDatabaseDetail,
  detailTabs: [{ key: "scripts", label: gettext("SQL Scripts"), icon: "code", View: ScriptsTab }],
};

export function DatabaseList({ sessionContext }: { sessionContext: SessionContext }) {
  return (
    <section className="mt-5 mb-5" id="database-list">
      <WorkbenchHelp
        title={gettext("Databases")}
        icon="ki-data"
        docsUrl="https://docs.smarter.sh/smarter-resources/smarter-database.html"
        helpText={gettext(
          "A Database is where an app keeps its records, such as appointments or orders. Smarter creates it, backs it up every night, and deletes it when its manifest says so. App Builder designs its tables with you, in SQL scripts that you approve.",
        )}
      />
      <TabbedListView sessionContext={sessionContext} tabbedListViewContext={context} />
    </section>
  );
}
