/**
 * AppBuilderProjects React Component
 *
 * App Builder's first page: the signed-in user's apps, and a button that starts a new one. The console renders it at
 * /app-builder.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - onOpen (function): Opens a project's page, by the project's id.
 * - onboarding (OnboardingContext): Which hints the user has seen. Without it, the tour doesn't open by itself.
 * - resume (boolean): Opens the app that the user worked on last at once, rather than the list, if they have one.
 */
import {
  gettext,
  interpolate,
  SearchBox,
  SkeletonChart,
  SmarterQueryProvider,
  useSmarterQueryClient,
  WorkbenchHelp,
  type SessionContext,
} from "@smarter/common";
import { useOnboarding, type OnboardingContext } from "@smarter/onboarding";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { AppsTable } from "./components/AppsTable";
import { AppBuilderTour, type TourStage } from "./components/tour/AppBuilderTour";
import { createProject, fetchProjects, PROJECTS_QUERY_KEY } from "./lib/api";
import { DOCS_URL } from "./lib/const";

export interface AppBuilderProjectsProps {
  sessionContext: SessionContext;
  onOpen: (projectId: string) => void;
  resume?: boolean;
  onboarding?: OnboardingContext | null;
}

function Projects({ sessionContext, onOpen, resume = false, onboarding = null }: AppBuilderProjectsProps) {
  const queryClient = useSmarterQueryClient();
  const [search, setSearch] = useState("");
  const onboardingState = useOnboarding(onboarding);
  const [tour, setTour] = useState<TourStage>(null);
  const query = useQuery(
    {
      queryKey: [PROJECTS_QUERY_KEY, "list"],
      queryFn: ({ signal }) => fetchProjects(sessionContext, signal),
      // a project that App Builder named since the last visit shows its new name.
      staleTime: 0,
    },
    queryClient,
  );
  const creation = useMutation(
    {
      mutationFn: () => createProject(sessionContext),
      onSuccess: (project) => onOpen(project.id),
    },
    queryClient,
  );

  const projects = query.data?.objects ?? [];
  // a list that an earlier visit left in the cache may name an app that was deleted since, so wait for the new one.
  const latest = resume && query.isFetchedAfterMount && query.isSuccess ? projects.at(0)?.id : undefined;
  useEffect(() => {
    if (latest) onOpen(latest);
  }, [latest, onOpen]);
  if (resume && !query.isError && (!query.isFetchedAfterMount || latest)) return <SkeletonChart height={320} />;
  return (
    <section className="mt-5 mb-5" id="smarter-app-builder">
      <WorkbenchHelp
        title={gettext("App Builder")}
        icon="ki-rocket"
        docsUrl={DOCS_URL}
        helpText={gettext(
          "Describe the AI application that you need, in your own words. App Builder asks about what matters, explains " +
            "your choices, and writes the design with you. Your apps and their conversations are private to you.",
        )}
      />
      {creation.isError && (
        <div className="alert alert-danger py-2" role="alert">
          {interpolate(gettext("The app could not be created: %(error)s"), { error: creation.error.message })}
        </div>
      )}
      {query.isError && (
        <div className="alert alert-danger py-2" role="alert">
          {interpolate(gettext("Your apps failed to load: %(error)s"), { error: query.error.message })}
        </div>
      )}
      <div className="pt-5 pb-5 card card-flush">
        <div className="m-0 p-0 card-body list-view">
          <div className="d-flex flex-wrap align-items-center justify-content-end gap-3 pe-3 mb-3">
            <SearchBox value={search} onChange={setSearch} placeholder={gettext("Search your apps")} />
            <button type="button" className="btn btn-sm btn-light" onClick={() => setTour("introduction")}>
              <i className="bi bi-signpost-2 me-1" aria-hidden="true" />
              {gettext("Tour")}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light"
              disabled={query.isFetching}
              title={gettext("Load the list again, with the latest changes")}
              onClick={() => void query.refetch()}
            >
              <i className="ki-outline ki-arrows-circle fs-4 me-1" aria-hidden="true" />
              {gettext("Refresh")}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={creation.isPending}
              onClick={() => creation.mutate()}
            >
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              {gettext("New app")}
            </button>
          </div>
          {!query.isError && (
            <AppsTable
              sessionContext={sessionContext}
              apps={projects}
              isLoading={query.isPending}
              search={search}
              onOpen={onOpen}
            />
          )}
        </div>
      </div>
      <AppBuilderTour onboarding={onboardingState} stage={tour} onStage={setTour} />
    </section>
  );
}

export function AppBuilderProjects(props: AppBuilderProjectsProps) {
  // the page and its dialogs share one cache, so that the list shows a rename or a delete at once.
  return (
    <SmarterQueryProvider>
      <Projects {...props} />
    </SmarterQueryProvider>
  );
}
