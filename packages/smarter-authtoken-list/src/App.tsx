/**
 *
 * Smarter AuthToken List React App.
 * Used to display a list of available authtokens.
 *
 */
import { CreateApiKeyButton, gettext, TabbedListView, WorkbenchHelp } from "@smarter/common";
import type { DetailTab, SessionContext, TabbedViewContext, TabKey, Tabs } from "@smarter/common";
import { resourceReportTabs, ResourceSummaryButton } from "@smarter/common/reports";

import type { AuthToken, AuthTokenListViewProps, AuthTokenDetailViewProps } from "./lib/Types";
import ListView from "./components/ListView";
import DetailView from "./components/DetailView";
import UsageAndBudgets from "./components/UsageAndBudgets";

const tabs: Tabs = [
  { key: "owned" as TabKey, label: gettext("Your AuthTokens") },
  { key: "shared" as TabKey, label: gettext("Shared AuthTokens") },
];

// Set the TabbedViewContext generic object type to AuthToken,
// then omit the two abstract attributes ListView and DetailView
// from TabbedViewContext and replace these with
// concrete React component types from this package.
export type AuthTokenTabbedViewContext = Omit<TabbedViewContext<AuthToken>, "ListView" | "DetailView"> & {
  ListView: React.ComponentType<AuthTokenListViewProps>;
  DetailView: React.ComponentType<AuthTokenDetailViewProps>;
  detailTabs: (Omit<DetailTab<AuthToken>, "View"> & { View: React.ComponentType<AuthTokenDetailViewProps> })[];
};

/**
 * The list's buttons: Create key, a key that may call the whole Smarter api, with every field of its metadata, after
 * which the list loads again, so that the new key is in it; and API key usage, the usage of every key that the user
 * may read, the unused ones too (see ResourceSummaryButton in @smarter/common/reports).
 */
function ListActions({ sessionContext, onRequery }: { sessionContext: SessionContext; onRequery: () => void }) {
  return (
    <>
      <CreateApiKeyButton sessionContext={sessionContext} onCreated={onRequery} />
      <ResourceSummaryButton sessionContext={sessionContext} kind="apikey" title={gettext("API key usage")} />
    </>
  );
}

const authtokenTabbedListViewContext: AuthTokenTabbedViewContext = {
  objectType: {} as AuthToken,
  objectTypeName: "authtoken",
  tabs: tabs,
  ListView: ListView,
  DetailView: DetailView,
  // an AuthToken's id is its key_id, by which the reports' urls name it.
  detailTabs: [
    { key: "usage", label: gettext("Usage & Budgets"), icon: "chart-simple", View: UsageAndBudgets },
    ...resourceReportTabs<AuthToken>("apikey", (authtoken) => authtoken.id),
  ],
  toolbarActions: ListActions,
};

interface AppProps {
  sessionContext: SessionContext;
}

function App({ sessionContext }: AppProps) {
  const title = gettext("AuthTokens");
  const icon = "ki-book-open";
  const docsUrl = "https://docs.smarter.sh/smarter-framework/developer-reference/lib/drf/models.html";
  const helpText = gettext(
    "Smarter Authtokens are a Django REST Framework API authentication token that can be associated with any Smarter resource, rather than being limited to a user account. This allows access to be scoped precisely: individual users and services can each be issued a token limited to a specific resource, rather than sharing one broad credential across an entire integration.",
  );
  return (
    <>
      <section className="mt-5 mb-5" id="authtoken-list">
        <WorkbenchHelp title={title} icon={icon} docsUrl={docsUrl} helpText={helpText} />
        <TabbedListView sessionContext={sessionContext} tabbedListViewContext={authtokenTabbedListViewContext} />
      </section>
    </>
  );
}

export default App;
