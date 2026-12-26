/**
 * AppBuilderProject React Component
 *
 * One app of the signed-in user's, which looks and works like VS Code, stripped down: a title bar with the app's commands,
 * the activity bar and its side bar, the editor, the chat, and a status bar. The chat, in which they design the app with
 * App Builder, is Smarter Chat in the project's own session. The person drags the gaps between the windows to resize them.
 * It is dark, as VS Code is, whatever the console's mode. It fills its container. The console renders it at /app-builder/:id.
 *
 * The backend streams what happens to the project (lib/live.ts), and the page then reads it again, so that the files, the
 * design document, the requirements, the decisions and the app's name change on the page while App Builder works. Without a
 * stream, it reads the project every few seconds.
 *
 * App Builder's team works in the background on a large job. Its plan is above the message box, and when App Builder reports
 * what it did, the chat reads the conversation again.
 *
 * The tour, for a new user, explains App Builder and then the page. It opens by itself once, and with the Tour command.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - projectId (string): The project's id.
 * - onClose (function): Leaves for the list of projects, when the user asks to, or has deleted this one.
 * - onboarding (OnboardingContext): Which hints the user has seen. Without it, the tour doesn't open by itself.
 * - onOpen (function): Opens another project, by its id, when the user follows App Builder's link to it in the chat.
 */
import {
  gettext,
  interpolate,
  SkeletonChart,
  useSmarterQueryClient,
  SmarterQueryProvider,
  useSplitter,
  type SessionContext,
} from "@smarter/common";
import { useOnboarding, type OnboardingContext } from "@smarter/onboarding";
import { SmarterChat } from "@smarter.sh/ui-chat";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState, type CSSProperties, type MouseEvent } from "react";
// the chat's styles, and KaTeX's, which the chat library leaves to the page.
import "@smarter.sh/ui-chat/dist/ui-chat.css";
import "katex/dist/katex.min.css";

import { ChatHint } from "./components/ChatHint";
import { CommandBar } from "./components/CommandBar";
import { ModelButton } from "./components/ModelButton";
import { StatusBar } from "./components/StatusBar";
import { TeamPanel } from "./components/TeamPanel";
import { AppBuilderTour, type TourStage } from "./components/tour/AppBuilderTour";
import { Workspace } from "./components/Workspace";
import { appOfLink } from "./lib/apps";
import { DOCUMENTS_WIDTH_STORAGE_KEY } from "./lib/const";
import { fetchProject, LIVE_REFRESH_MILLISECONDS, PROJECT_REFRESH_MILLISECONDS, PROJECTS_QUERY_KEY } from "./lib/api";
import { LiveContext, useProjectEvents } from "./lib/live";
import "./styles.css";

export interface AppBuilderProjectProps {
  sessionContext: SessionContext;
  projectId: string;
  onClose: () => void;
  onOpen: (projectId: string) => void;
  onboarding?: OnboardingContext | null;
}

function Project({ sessionContext, projectId, onClose, onOpen, onboarding = null }: AppBuilderProjectProps) {
  const queryClient = useSmarterQueryClient();
  const live = useProjectEvents(projectId, queryClient);
  const panesRef = useRef<HTMLDivElement>(null);
  const onboardingState = useOnboarding(onboarding);
  const [folderRequests, setFolderRequests] = useState(0);
  const [tour, setTour] = useState<TourStage>(null);
  // the chat opens links in a new tab. A link to another app opens it here instead, unless a key asks for a new tab.
  const followAppLink = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    const id = link && appOfLink(link.href);
    if (!id || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onOpen(id);
  };
  const { width, separatorProps } = useSplitter(panesRef, {
    storageKey: DOCUMENTS_WIDTH_STORAGE_KEY,
    label: gettext("Resize the chat"),
    defaultWidth: 65,
    minimumWidth: 30,
    maximumWidth: 80,
  });
  const query = useQuery(
    {
      queryKey: [PROJECTS_QUERY_KEY, "project", projectId],
      queryFn: ({ signal }) => fetchProject(sessionContext, projectId, signal),
      staleTime: 0,
      // a project that never loaded isn't asked for again and again: e.g. it doesn't exist.
      refetchInterval: ({ state }) => {
        if (!state.data) return false;
        return live.isLive ? LIVE_REFRESH_MILLISECONDS : PROJECT_REFRESH_MILLISECONDS;
      },
    },
    queryClient,
  );

  if (query.isPending) return <SkeletonChart height={320} />;
  // a refresh that fails keeps what the page already has.
  if (!query.data) {
    return (
      <div className="alert alert-danger" role="alert">
        <p>{interpolate(gettext("The app failed to load: %(error)s"), { error: query.error?.message ?? "" })}</p>
        <button type="button" className="btn btn-sm btn-light border" onClick={onClose}>
          {gettext("All apps")}
        </button>
      </div>
    );
  }
  const { project, chat } = query.data;
  return (
    <LiveContext value={live}>
      <section className="smarter-app-builder" data-bs-theme="dark" aria-label={project.name}>
        <CommandBar
          sessionContext={sessionContext}
          detail={query.data}
          onClose={onClose}
          onTour={() => setTour("introduction")}
          onFolder={() => setFolderRequests((previous) => previous + 1)}
        />
        <div
          className="smarter-app-builder-panes"
          ref={panesRef}
          style={{ "--smarter-app-builder-documents": `${width}%` } as CSSProperties}
        >
          <Workspace sessionContext={sessionContext} detail={query.data} folderRequests={folderRequests} />
          <div className="smarter-app-builder-separator" {...separatorProps} />
          {/* the links in the chat are what the person clicks, or presses Enter on. */}
          <div className="smarter-app-builder-chat smarter-app-builder-panel" onClickCapture={followAppLink}>
            <SmarterChat
              key={chat.sessionKey}
              apiUrl={chat.apiUrl}
              sessionKey={chat.sessionKey}
              layout="thread"
              headerInfo={<ModelButton llm={chat.llm} />}
              banter={false}
              historyKey={chat.historyKey}
              messageNotice={
                <>
                  <TeamPanel
                    sessionContext={sessionContext}
                    projectId={projectId}
                    team={query.data.team}
                    isReporting={chat.isReporting}
                  />
                  {query.data.explainsGit && <ChatHint />}
                </>
              }
              csrfCookieName={sessionContext.csrfCookieName}
              cookieDomain={sessionContext.cookieDomain}
              debugMode={sessionContext.debugMode}
              smarterRequestId={sessionContext.smarterRequestId}
            />
          </div>
        </div>
        <StatusBar detail={query.data} />
        <AppBuilderTour onboarding={onboardingState} stage={tour} onStage={setTour} hasWindows />
      </section>
    </LiveContext>
  );
}

export function AppBuilderProject(props: AppBuilderProjectProps) {
  // the page and its dialogs share one cache, so that a command's result shows at once.
  return (
    <SmarterQueryProvider>
      <Project {...props} />
    </SmarterQueryProvider>
  );
}
