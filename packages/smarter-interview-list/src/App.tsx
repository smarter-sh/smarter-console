/**
 *
 * Smarter Interview List React App.
 * Used to display a list of the user's Interviews, and those shared with them.
 *
 */
import { gettext, TabbedListView, WorkbenchHelp } from "@smarter/common";
import type { SessionContext, TabbedViewContext, TabKey, Tabs } from "@smarter/common";
import { InterviewReport } from "@smarter/interview-reports";

import type { Interview, InterviewListViewProps, InterviewDetailViewProps } from "./lib/Types";
import ListView from "./components/ListView";
import DetailView from "./components/DetailView";

const tabs: Tabs = [
  { key: "owned" as TabKey, label: gettext("Your Interviews") },
  { key: "shared" as TabKey, label: gettext("Shared Interviews") },
];

// Set the TabbedViewContext generic object type to Interview,
// then omit the two abstract attributes ListView and DetailView
// from TabbedViewContext and replace these with
// concrete React component types from this package.
export type InterviewTabbedViewContext = Omit<TabbedViewContext<Interview>, "ListView" | "DetailView"> & {
  ListView: React.ComponentType<InterviewListViewProps>;
  DetailView: React.ComponentType<InterviewDetailViewProps>;
};

/** An Interview's Reports tab: what its runs add up to, and its runs. See @smarter/interview-reports. */
function ReportsTab({ sessionContext, object }: InterviewDetailViewProps) {
  return <InterviewReport sessionContext={sessionContext} interviewId={object.id} />;
}

const interviewTabbedListViewContext: InterviewTabbedViewContext = {
  objectType: {} as Interview,
  objectTypeName: "interview",
  tabs: tabs,
  ListView: ListView,
  DetailView: DetailView,
  detailTabs: [{ key: "reports", label: gettext("Reports"), icon: "graph-up", View: ReportsTab }],
};

interface AppProps {
  sessionContext: SessionContext;
}

function App({ sessionContext }: AppProps) {
  const title = gettext("Interviews");
  const icon = "ki-questionnaire-tablet";
  const docsUrl = "https://docs.smarter.sh/smarter-resources/smarter-interview.html";
  const helpText = gettext(
    "An Interview is a series of steps that an LLMClient asks the people who chat with it: a survey, a quiz, an order, a booking, an application, a triage, an attestation, a poll or a checklist. Each step asks a question with options, a rating or a written answer, or shows content, and the answers decide which step comes next. The LLM can fill in a step's options when it is shown, and the answers can be sent to one of the LLMClient's tools when the run ends.",
  );
  return (
    <>
      <section className="mt-5 mb-5" id="interview-list">
        <WorkbenchHelp title={title} icon={icon} docsUrl={docsUrl} helpText={helpText} />
        <TabbedListView sessionContext={sessionContext} tabbedListViewContext={interviewTabbedListViewContext} />
      </section>
    </>
  );
}

export default App;
