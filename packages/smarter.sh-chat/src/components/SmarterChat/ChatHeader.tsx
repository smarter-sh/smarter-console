/**
 * The chat's header: the LLMClient's logo, its name and model, and the chat's buttons. Beneath it, while the session
 * holds the LLMClient's Interview, how far the person is through it. See components/InterviewProgress.
 *
 * The chat UI kit's ChatContainer recognizes its parts by their component, so this one is rendered with
 * as={ConversationHeader}, which says which part it is.
 */
import { Avatar, Button, ConversationHeader } from "@chatscope/chat-ui-kit-react";
import type { ReactNode } from "react";

import { gettext, interpolate, ngettext, pgettext } from "@/lib/i18n";
import type { ChatConfig, InterviewProgress as InterviewProgressType } from "@/types";
import AppTitle from "@/components/AppTitle";
import InterviewProgress from "@/components/InterviewProgress";
import {
  DownloadRequestIcon,
  ForgetMeIcon,
  NewChatIcon,
  ProductionIcon,
  SandboxIcon,
} from "@/components/SmarterChat/icons";
import type { ForgetMe } from "@/components/SmarterChat/useForgetMe";

interface ChatHeaderProps {
  /** Which part of the ChatContainer this is. See above. */
  as: typeof ConversationHeader;
  config: ChatConfig | null;
  configError: string | null;
  logoUrl: string | null;
  /** Whether the header has the Sandbox / Production mode switch. */
  toggleMetadata: boolean;
  /** true in sandbox mode. */
  showMetadata: boolean;
  /** What the page shows beside the name. */
  headerInfo?: ReactNode;
  onMode: (showMetadata: boolean) => void;
  canDownload: boolean;
  onDownload: () => void;
  /** Starts a new chat, or null for a chat that stays in the session that the page chose, which has no button. */
  onNewChat: (() => void) | null;
  /** The page's own buttons. */
  headerActions: ReactNode;
  /** How far the person is through the LLMClient's Interview, if the session started one. */
  interview?: InterviewProgressType | null;
  /** The "Forget me" button's state, for a visitor whom the LLMClient may profile. See useForgetMe. */
  forgetMe?: ForgetMe | null;
}

/** The question that the "Forget me" button asks before it deletes the visitor's profile, in the chat's language. */
function forgetMeQuestion(): string {
  return gettext(
    "Delete what this assistant has learned about what you like? Your conversations stay, and it starts learning again from your next like or dislike.",
  );
}

function ChatHeader({
  config,
  configError,
  logoUrl,
  toggleMetadata,
  showMetadata,
  headerInfo = null,
  onMode,
  canDownload,
  onDownload,
  onNewChat,
  headerActions,
  interview = null,
  forgetMe = null,
}: ChatHeaderProps) {
  const llmclient = config?.llmclient;
  const isReady = !!config;
  const title = llmclient ? `${llmclient.app_name} v${llmclient.version || "1.0.0"}` : "";
  const totalTools = llmclient?.total_tools ?? 0;
  let info = "";
  if (llmclient && totalTools > 0) {
    info = interpolate(
      // Translators: the LLM provider and model of the chat, e.g. "openai gpt-4o-mini with 3 additional tools".
      ngettext(
        "%(provider)s %(model)s with %(count)s additional tool",
        "%(provider)s %(model)s with %(count)s additional tools",
        totalTools,
      ),
      { provider: llmclient.provider, model: llmclient.default_model, count: totalTools },
    );
  } else if (llmclient) {
    info = `${llmclient.provider} ${llmclient.default_model}`;
  }
  const isValid = config?.meta_data?.is_valid ?? config?.meta_data?.ready ?? true;
  const isDeployed = !!(config?.meta_data?.is_deployed ?? llmclient?.deployed);

  let headerName;
  if (configError) {
    headerName = gettext("Smarter Chat is not available");
  } else if (isReady && !showMetadata) {
    // Production mode shows the chat as its users see it: the app name, and nothing about how it's built.
    headerName = <span className="smarter-chat-title">{llmclient?.app_name ?? ""}</span>;
    info = "";
  } else if (isReady) {
    headerName = <AppTitle title={title} isReady={isReady} isValid={isValid} isDeployed={isDeployed} />;
  } else {
    headerName = gettext("Configuring workbench...");
  }

  if (isReady && headerInfo) {
    headerName = (
      <>
        {headerName} <span className="smarter-chat-title-info">{headerInfo}</span>
      </>
    );
  }

  return (
    <>
      <ConversationHeader>
        {logoUrl && isReady && <Avatar className="smarter-chat-logo" src={logoUrl} name={llmclient?.app_name ?? ""} />}
        <ConversationHeader.Content userName={headerName} info={isReady ? info : ""} />
        <ConversationHeader.Actions>
          {toggleMetadata && (
            <div role="group" aria-label={gettext("Chat mode")} className="smarter-chat-mode-toggle">
              <Button
                className="smarter-chat-toolbar-button smarter-chat-mode-option"
                icon={<SandboxIcon />}
                aria-pressed={showMetadata}
                onClick={() => onMode(true)}
                title={gettext("Sandbox mode: Smarter's system, tool and meta data messages are displayed.")}
              >
                <span className="smarter-chat-toolbar-label">
                  {/* Translators: the sandbox mode option of the chat's mode switch. */}
                  {pgettext("chat mode", "Sandbox")}
                </span>
              </Button>
              <Button
                className="smarter-chat-toolbar-button smarter-chat-mode-option"
                icon={<ProductionIcon />}
                aria-pressed={!showMetadata}
                onClick={() => onMode(false)}
                title={gettext("Production mode: the conversation is displayed as its users see it.")}
              >
                <span className="smarter-chat-toolbar-label">
                  {/* Translators: the production mode option of the chat's mode switch. */}
                  {pgettext("chat mode", "Production")}
                </span>
              </Button>
            </div>
          )}
          {toggleMetadata && showMetadata && (
            <Button
              className="smarter-chat-toolbar-button smarter-chat-download-request"
              icon={<DownloadRequestIcon />}
              onClick={() => onDownload()}
              disabled={!canDownload}
              title={gettext(
                "Download this chat as the JSON request that Smarter sends to the LLM provider, for curl or the Prompt Passthrough.",
              )}
              aria-label={gettext("Download the LLM provider request")}
            />
          )}
          {forgetMe?.canForget && (
            <Button
              className="smarter-chat-toolbar-button smarter-chat-forget-me"
              icon={<ForgetMeIcon />}
              disabled={!isReady || forgetMe.forgetting}
              onClick={() => {
                if (window.confirm(forgetMeQuestion())) void forgetMe.forget();
              }}
              title={gettext("Forget what this assistant has learned about what you like")}
              aria-label={gettext("Forget me")}
            />
          )}
          {forgetMe?.forgotten && (
            <span role="status" className="smarter-chat-forgotten">
              {gettext("Forgotten")}
            </span>
          )}
          {onNewChat && (
            <Button
              className="smarter-chat-toolbar-button"
              icon={<NewChatIcon />}
              onClick={onNewChat}
              title={gettext("Start a new chat")}
              aria-label={gettext("Start a new chat")}
            />
          )}
          {headerActions}
        </ConversationHeader.Actions>
      </ConversationHeader>
      {interview && <InterviewProgress progress={interview} />}
    </>
  );
}

export default ChatHeader;
