/**
 * What the app is built from, in the editor, in place of the text of docs/ARCHITECTURE.svg: the diagram of the Workbench's
 * Architecture tab, for the whole app, with what the platform has of each part now. The file itself is the same tree as a
 * picture, for the app's readers on GitHub.
 */
import { gettext, SkeletonText, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { ArchitectureCanvas } from "@smarter/llmclient-architecture";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { ARCHITECTURE_REFRESH_MILLISECONDS, fetchArchitecture, PROJECTS_QUERY_KEY } from "../lib/api";

export interface ArchitectureViewProps {
  sessionContext: SessionContext;
  projectId: string;
  /** When App Builder last changed something, after which the tree is read again. */
  updatedAt: string;
}

export function ArchitectureView({ sessionContext, projectId, updatedAt }: ArchitectureViewProps) {
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [PROJECTS_QUERY_KEY, "architecture", projectId, updatedAt],
      queryFn: ({ signal }) => fetchArchitecture(sessionContext, projectId, signal),
      // the tree stays on screen while it is read again.
      placeholderData: keepPreviousData,
      refetchInterval: ARCHITECTURE_REFRESH_MILLISECONDS,
    },
    queryClient,
  );
  return (
    <>
      {query.error && (
        <div className="alert alert-danger" role="alert">
          {query.error.message}
        </div>
      )}
      {query.isPending && <SkeletonText />}
      {query.data && (
        <div className="smarter-architecture smarter-app-builder-architecture">
          {query.data.tree.children.length === 0 && (
            <p className="smarter-app-builder-empty p-5 mb-0">
              {gettext("The app's resources appear here as App Builder writes their manifests.")}
            </p>
          )}
          <ArchitectureCanvas
            tree={query.data.tree}
            label={gettext("What this app is built from")}
            onReload={() => void query.refetch()}
          />
        </div>
      )}
    </>
  );
}
