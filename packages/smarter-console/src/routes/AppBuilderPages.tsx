/**
 * /app-builder: Smarter App Builder, @smarter/app-builder's pages. The first opens the app that the signed-in user
 * worked on last, or lists their apps with ?show=all, or if they have none. /app-builder/:id is one app: its files, its
 * documents, and its conversation. Every signed-in user may open them, and sees their own projects only. See smarter.apps.frontoffice.appbuilder.
 */
import { AppBuilderProject, AppBuilderProjects } from "@smarter/app-builder";
import { useCallback, useMemo } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";

import { APP_BUILDER_API_URL, APP_BUILDER_PATH } from "@/lib/const";
import { djangoSessionContext } from "@/lib/djangoSession";
import { onboardingContext } from "@/lib/welcome";
import { useConsoleSession } from "@/session/context";

import "./AppBuilderPages.css";

/** The requests' context and the tour's state, made once per session, so that the chat isn't reconfigured on every render. */
function useAppBuilderContext() {
  const { session } = useConsoleSession();
  const sessionContext = useMemo(
    () => (session ? djangoSessionContext(session, APP_BUILDER_API_URL) : null),
    [session],
  );
  const onboarding = useMemo(() => (session ? onboardingContext(session) : null), [session]);
  return { sessionContext, onboarding };
}

/** The user's projects. */
export function AppBuilderPage() {
  const { sessionContext, onboarding } = useAppBuilderContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resume = searchParams.get("show") !== "all";
  // an app that opens by itself takes this page's place in the history, so that Back leaves App Builder.
  const open = useCallback(
    (id: string) => void navigate(`${APP_BUILDER_PATH}/${encodeURIComponent(id)}`, { replace: resume }),
    [navigate, resume],
  );
  if (!sessionContext) return null;
  return <AppBuilderProjects sessionContext={sessionContext} onOpen={open} resume={resume} onboarding={onboarding} />;
}

/** One project. */
export function AppBuilderProjectPage() {
  const { sessionContext, onboarding } = useAppBuilderContext();
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const close = useCallback(() => void navigate(`${APP_BUILDER_PATH}?show=all`), [navigate]);
  const open = useCallback(
    (other: string) => void navigate(`${APP_BUILDER_PATH}/${encodeURIComponent(other)}`),
    [navigate],
  );
  if (!sessionContext) return null;
  return (
    <div className="smarter-app-builder-page">
      <AppBuilderProject
        key={id}
        sessionContext={sessionContext}
        projectId={id}
        onClose={close}
        onOpen={open}
        onboarding={onboarding}
      />
    </div>
  );
}
