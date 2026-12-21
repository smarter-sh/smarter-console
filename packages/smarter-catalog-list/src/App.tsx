/**
 *
 * Smarter Catalog List React App.
 * Used to display a list of the user's Catalogs, and those shared with them.
 *
 */
import { gettext, TabbedListView, WorkbenchHelp } from "@smarter/common";
import type { SessionContext, TabbedViewContext, TabKey, Tabs } from "@smarter/common";

import type { Catalog, CatalogListViewProps, CatalogDetailViewProps } from "./lib/Types";
import ListView from "./components/ListView";
import DetailView from "./components/DetailView";

const tabs: Tabs = [
  { key: "owned" as TabKey, label: gettext("Your Catalogs") },
  { key: "shared" as TabKey, label: gettext("Shared Catalogs") },
];

// Set the TabbedViewContext generic object type to Catalog,
// then omit the two abstract attributes ListView and DetailView
// from TabbedViewContext and replace these with
// concrete React component types from this package.
export type CatalogTabbedViewContext = Omit<TabbedViewContext<Catalog>, "ListView" | "DetailView"> & {
  ListView: React.ComponentType<CatalogListViewProps>;
  DetailView: React.ComponentType<CatalogDetailViewProps>;
};

const catalogTabbedListViewContext: CatalogTabbedViewContext = {
  objectType: {} as Catalog,
  objectTypeName: "catalog",
  tabs: tabs,
  ListView: ListView,
  DetailView: DetailView,
};

interface AppProps {
  sessionContext: SessionContext;
}

function App({ sessionContext }: AppProps) {
  const title = gettext("Catalogs");
  const icon = "ki-shop";
  const docsUrl = "https://docs.smarter.sh/smarter-resources/smarter-catalog.html";
  const helpText = gettext(
    "A Catalog is what a business sells, written down once where Smarter can check it: its items, the choices that each item offers, such as a size or extra toppings, and their prices, as exact decimals in one currency. Smarter validates a Catalog when it is applied, so that an order Interview can take orders from it without the LLM inventing an item or a price.",
  );
  return (
    <>
      <section className="mt-5 mb-5" id="catalog-list">
        <WorkbenchHelp title={title} icon={icon} docsUrl={docsUrl} helpText={helpText} />
        <TabbedListView sessionContext={sessionContext} tabbedListViewContext={catalogTabbedListViewContext} />
      </section>
    </>
  );
}

export default App;
