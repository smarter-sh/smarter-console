/**
 * DetailView React Component
 *
 * The Details tab of an Interview's detail, which the list opens when one of its rows is chosen (see TabbedListView
 * and ResourceDetail in @smarter/common): the Interview's description and actions, how it runs, its steps, and the
 * metadata that every resource has.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context for the actions.
 * - object (Interview): The Interview.
 * - onRequery (function): Reloads the list, after an action changes it.
 * - filtering (Filtering): Narrows the list by a tag or annotation that is clicked.
 */
import { DetailField, DetailOverview, DetailSection, gettext, ResourceMetadataSection } from "@smarter/common";

import type { InterviewDetailViewProps } from "../../lib/Types";
import { modeLabel } from "../../lib/const";
import { Toolbar } from "../Toolbar";

function DetailView({ sessionContext, object: interview, onRequery, filtering }: InterviewDetailViewProps) {
  return (
    <>
      <DetailOverview description={interview.description}>
        <span className="badge badge-light-primary fw-semibold">{modeLabel(interview.mode)}</span>
        <Toolbar sessionContext={sessionContext} interview={interview} onRequery={onRequery} />
      </DetailOverview>

      <DetailSection title={gettext("How it runs")} icon="questionnaire-tablet">
        <DetailField label={gettext("Mode")} value={modeLabel(interview.mode)} />
        <DetailField label={gettext("Steps")} value={interview.stepCount} type="number" />
        <DetailField
          label={gettext("First step")}
          value={interview.start || null}
          type="code"
          help={gettext("The step that a run starts at. The first step, when it is empty.")}
        />
        <DetailField
          label={gettext("Submit tool")}
          value={interview.submit?.tool ?? null}
          type="code"
          help={gettext("The LLMClient's tool that receives the answers when a run ends.")}
        />
      </DetailSection>

      <DetailSection title={gettext("Steps")} icon="row-vertical">
        {interview.steps.map((step) => (
          <DetailField key={step.name} label={step.name} value={`${step.type}: ${step.prompt}`} wide />
        ))}
      </DetailSection>

      <ResourceMetadataSection resource={interview} filtering={filtering}>
        <DetailField label={gettext("RFC 1034 compliant name")} value={interview.rfc1034CompliantName} type="code" />
      </ResourceMetadataSection>
    </>
  );
}

export default DetailView;
