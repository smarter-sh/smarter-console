/**
 * The Reports and History tabs of a list's resource detail, for every kind that the resource usage reports cover:
 * LLMClients, API keys, Custom Domains, LLM tools, Extensions, MCPClients, Vectorsearches and Vectorstores. A list
 * adds them to its TabbedViewContext's detailTabs, or to a tab's own, e.g. the LLM tool list's Extensions tab:
 *
 *     detailTabs: resourceReportTabs<LLMClient>("llmclient", (llmclient) => String(llmclient.id)),
 */
import { gettext } from "../../lib/i18n";
import type { DetailTab, DetailViewBaseProps, SessionContext } from "../../lib/Types";

import type { ResourceReportKind } from "./api";
import { ResourceHistory } from "./ResourceHistory";
import { ResourceReports } from "./ResourceReports";

/**
 * A resource's Reports and History tabs.
 *
 * @param kind - The resources' kind, which chooses the reports' api.
 * @param resourceId - A resource's id in the api's urls: its id, an API key's key id, or an Extension's slug.
 * @returns The two tabs, Reports then History.
 */
export function resourceReportTabs<T>(kind: ResourceReportKind, resourceId: (object: T) => string): DetailTab<T>[] {
  function Reports({ sessionContext, object }: DetailViewBaseProps<T, SessionContext>) {
    return <ResourceReports sessionContext={sessionContext} kind={kind} resourceId={resourceId(object)} />;
  }
  function History({ sessionContext, object }: DetailViewBaseProps<T, SessionContext>) {
    return <ResourceHistory sessionContext={sessionContext} kind={kind} resourceId={resourceId(object)} />;
  }
  return [
    { key: "reports", label: gettext("Reports"), icon: "graph-up", View: Reports },
    { key: "history", label: gettext("History"), icon: "time", View: History },
  ];
}
