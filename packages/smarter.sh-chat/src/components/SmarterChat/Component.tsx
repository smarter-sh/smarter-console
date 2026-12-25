/**
 * SmarterChat: a chat with a Smarter LLMClient.
 *
 * It fetches the LLMClient's configuration, which includes the chat session's history, then sends
 * the chat thread to the LLMClient's prompt api with each new message, and adds the response's
 * messages to the thread. With verbose, the configuration's diagnostic parts, e.g. the session's
 * tool calls, are fetched too (with ?verbose=true), and again after each prompt. Failed prompts are
 * displayed in the thread, as "smarter_error" messages.
 *
 * While a prompt runs:
 *
 * - its progress (e.g. its tool calls and MCP server requests) is displayed in the thread, with a
 *   spinner beside its current step, and is replaced by the response's messages when it finishes.
 * - BANTER_DELAY_MS after it is sent, the assistant replies with a chat bubble of silly banter, with
 *   a twinkling sparkle, whose line changes every BANTER_INTERVAL_MS until the response replaces it.
 *   See lib/banter.ts.
 *
 * Messages are displayed by what they hold (see lib/messages.ts):
 *
 * - Markdown: the LLM's replies and the backend's messages. The user's are displayed as typed,
 *   except for their links and images.
 * - Code blocks: syntax highlighted, with a copy button. Long ones are collapsed, with a button that
 *   shows the rest. See lib/code.ts.
 * - Math, in LaTeX, is typeset, and mermaid code blocks are diagrams. See lib/math.ts and
 *   lib/mermaid.ts.
 * - Media: images, svg graphics, audio and video players, and diagrams, each with a download button.
 *   See lib/media.ts.
 * - Data: a message from anyone that is only JSON (pretty printed), a Smarter manifest (yaml, with a
 *   download button), or CSV or TSV (a table). See lib/data.ts.
 * - Tool calls: an assistant message that only calls tools is "Called <tool>", which opens to show
 *   the arguments. It is metadata, displayed only in sandbox mode.
 * - Direction: each paragraph reads left to right or right to left, by its text, as does the
 *   message input. Code always reads left to right. See styles.css.
 *
 * If the LLMClient takes feedback (its manifest's spec.config.feedback), people like or dislike the LLM's messages with
 * the buttons beneath them, or by swiping them. Each vote is saved at once. See components/MessageFeedback.
 *
 * When it helps, the LLM asks a question that has options to pick from: which of two things the person prefers, or a
 * multiple choice question. It is displayed in the thread, and the person's answer is their next message. A message that
 * they type instead skips the question. See components/ContentChoice.
 *
 * With layout="thread", the conversation is a thread rather than chat bubbles, which lists the assistant's steps. See
 * ChatTranscript.tsx.
 *
 * With toggleMetadata, the header has a Sandbox / Production mode switch.
 *
 * - Sandbox mode: the thread also displays Smarter's system, tool and meta data messages, and the
 *   assistant's tool calls. The header has a button that downloads the conversation as the JSON
 *   request that Smarter sends to the LLM provider, without Smarter's own messages and fields, for
 *   curl or the Prompt Passthrough page.
 * - Production mode: the thread displays only the conversation, as the LLMClient's users see it.
 *
 * When the chat is narrow, the header's buttons show only their icons. See styles.css.
 *
 * A page that hosts the chat, e.g. the Smarter web console's Prompt Engineer's Workbench, which puts
 * its developer Console beside it, follows it with onConfig, onNewChat and onModeChange, asks it to
 * reload its configuration with reloadKey, and adds its own buttons to the header with headerActions.
 *
 * The LLMClient's styles (its manifest's spec.config.styles) set its logo, which is displayed in
 * the header, its avatars, its background image, its fonts and its colors. See lib/styles.ts.
 *
 * The chat's own text, e.g. its buttons' labels, is in the language that the `language` prop asks
 * for, or else the page's, or else the browser's: English, Spanish, French or Brazilian Portuguese.
 * See lib/i18n.tsx. The LLMClient's own text, e.g. its welcome message and its example prompts, and
 * the messages of the conversation are displayed as they are.
 *
 * This component puts the chat's parts together. Each part is a module of this folder:
 *
 * - useConfiguration.ts: the LLMClient's configuration, and what every request to the platform needs.
 * - useThread.ts: the messages, and what waits for the person.
 * - useFeedback.ts: the likes and dislikes.
 * - useChatSession.ts: starting, restoring and leaving a session.
 * - usePrompt.ts: sending prompts, and their progress.
 * - useApprovalWait.ts: a tool call that waits for one of the LLMClient's approvers, until the worker answers it.
 * - useHistoryKey.ts: messages that the platform wrote in the session by itself.
 * - useAttachments.ts and AttachmentChips.tsx: the files that the person attaches to a message.
 * - useProviderRequest.ts: the download of the latest prompt's request to the LLM provider.
 * - useChatElement.ts: what the chat does to its own element, e.g. the clicks on the messages' buttons.
 * - ChatHeader.tsx, ChatThread.tsx and ChatTranscript.tsx: what is displayed.
 */
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import {
  ChatContainer,
  ConversationHeader,
  MainContainer,
  MessageInput,
  MessageList,
  TypingIndicator,
} from "@chatscope/chat-ui-kit-react";
import { useMemo, useRef, useState, type ChangeEvent, type ClipboardEvent } from "react";

import { activateLanguage, gettext, interpolate } from "@/lib/i18n";
import { escapeHtml, sanitizeInput } from "@/lib/messages";
import { pastePlainText } from "@/lib/paste";
import { safeImageUrl, styleVariables, useGoogleFont } from "@/lib/styles";
import type { SmarterChatProps } from "@/types";
import ErrorBoundary from "@/components/ErrorBoundary";
import ChatHeader from "@/components/SmarterChat/ChatHeader";
import ChatThread from "@/components/SmarterChat/ChatThread";
import ChatTranscript from "@/components/SmarterChat/ChatTranscript";
import { filesOf, useAttachments } from "@/components/SmarterChat/useAttachments";
import { useChatElement } from "@/components/SmarterChat/useChatElement";
import { useChatSession } from "@/components/SmarterChat/useChatSession";
import { useConfiguration } from "@/components/SmarterChat/useConfiguration";
import { useFeedback } from "@/components/SmarterChat/useFeedback";
import { useForgetMe } from "@/components/SmarterChat/useForgetMe";
import MessageBox from "@/components/SmarterChat/MessageBox";
import { useHistoryKey } from "@/components/SmarterChat/useHistoryKey";
import { useMicrophone } from "@/components/SmarterChat/useMicrophone";
import { usePrompt } from "@/components/SmarterChat/usePrompt";
import { useApprovalWait } from "@/components/SmarterChat/useApprovalWait";
import { useProviderRequest } from "@/components/SmarterChat/useProviderRequest";
import { useThread } from "@/components/SmarterChat/useThread";
import "@/components/SmarterChat/styles.css";
import "@/components/SmarterChat/transcript.css";

function SmarterChat(props: SmarterChatProps) {
  const {
    toggleMetadata = false,
    layout = "bubbles",
    headerInfo = null,
    streamProgress = true,
    banter = true,
    language = null,
    verbose = false,
    headerActions = null,
    messageNotice = null,
    onNewChat,
  } = props;
  // before anything below translates a message. See lib/i18n.tsx.
  const activeLanguage = activateLanguage(language);
  const configuration = useConfiguration(props);
  const thread = useThread(props);
  const feedback = useFeedback(configuration);
  const forgetMe = useForgetMe(configuration, thread.addError);
  const { configError, startChat, startNewChat } = useChatSession({ configuration, thread, feedback, onNewChat });
  const prompt = usePrompt({ configuration, thread, startChat, streamProgress, hasBanter: banter, verbose });
  const { waitsForApprover } = useApprovalWait(configuration, thread);
  useHistoryKey(configuration, thread, props.historyKey);
  const { hasProviderRequest, downloadProviderRequest } = useProviderRequest(configuration, thread);
  const { chatAppRef, brokenImages } = useChatElement(activeLanguage, thread);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // the message box's html, which the chat sets too: a recording's text goes in it, for the person to change.
  const [draft, setDraft] = useState("");
  const [draftHasText, setDraftHasText] = useState(false);
  const microphone = useMicrophone(
    configuration,
    (text) => {
      setDraft((html) => (html ? `${html} ${escapeHtml(text)}` : escapeHtml(text)));
      setDraftHasText(true);
    },
    thread.addError,
  );
  const attachments = useAttachments(configuration, chatAppRef);
  const { config } = configuration;
  const { isTyping } = thread;

  // MessageInput passes its html, text content and inner text. The text has no html.
  const handleSend = (innerHtml: string, textContent: string, innerText: string) => {
    const text = innerText ?? textContent ?? sanitizeInput(innerHtml);
    // a file that is still being read is sent once it is ready.
    if (!text.trim() || attachments.isBusy) return;
    setDraft("");
    setDraftHasText(false);
    void prompt.sendMessage(text, attachments.take());
  };

  const sendFiles = () => {
    // Translators: what the person's message says when they send files without writing anything.
    void prompt.sendMessage(gettext("Please look at what I attached."), attachments.take());
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const files = attachments.available ? filesOf(event.clipboardData) : [];
    if (files.length === 0) {
      // text copied from a chat bubble, e.g. an example prompt, pastes without the bubble's styles.
      pastePlainText(event);
      return;
    }
    event.preventDefault();
    attachments.add(files);
  };

  const handleChange = (innerHtml: string, textContent: string) => {
    setDraft(innerHtml);
    setDraftHasText(textContent.trim().length > 0);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    const [file] = files;
    if (!file) return;
    if (attachments.available) {
      attachments.add(files);
      event.target.value = "";
      return;
    }
    // an LLMClient without spec.config.media.attachments gets a text file's text as the message.
    file.text().then((text) => void prompt.sendMessage(text));
    event.target.value = "";
  };

  const llmclient = config?.llmclient;
  const isReady = !!config;
  const canSendFiles = isReady && !waitsForApprover && !draftHasText && attachments.hasReady && !attachments.isBusy;
  const styles = llmclient?.styles;
  const rootStyle = useMemo(() => styleVariables(styles), [styles]);
  useGoogleFont(styles?.google_font);
  const imageUrl = (url: string | null | undefined) => {
    const safeUrl = safeImageUrl(url);
    return safeUrl && !brokenImages.has(safeUrl) ? safeUrl : null;
  };
  const logoUrl = imageUrl(styles?.app_logo_url);
  const assistantAvatarUrl = imageUrl(styles?.assistant_avatar_url);
  const userAvatarUrl = imageUrl(styles?.user_avatar_url);
  const assistant = llmclient?.app_assistant ?? gettext("Assistant");
  const currentStep = prompt.progress.at(-1)?.message;
  const typingText = currentStep
    ? // Translators: the assistant's name, and the current step of the running prompt, which is in English.
      interpolate(gettext("%(assistant)s: %(step)s"), { assistant, step: currentStep })
    : interpolate(gettext("%(assistant)s is typing"), { assistant });

  const isThread = layout === "thread";
  const Conversation = isThread ? ChatTranscript : ChatThread;

  return (
    <div
      id="smarter_chat_component_container"
      className={isThread ? "SmarterChat SmarterChatThread" : "SmarterChat"}
      style={rootStyle}
    >
      <div className="smarter-chat-container">
        <div role="region" aria-label={gettext("Chat")} className="smarter-chat-app">
          <div className={`chat-app ${attachments.isDropping ? "smarter-chat-dropping" : ""}`} ref={chatAppRef}>
            <ErrorBoundary>
              <MainContainer style={{ width: "100%", height: "100%" }}>
                <ChatContainer className="smarter-chat-container-inner">
                  <ChatHeader
                    as={ConversationHeader}
                    config={config}
                    configError={configError}
                    logoUrl={logoUrl}
                    toggleMetadata={toggleMetadata}
                    showMetadata={thread.showMetadata}
                    headerInfo={headerInfo}
                    onMode={thread.setMode}
                    canDownload={isReady && !isTyping && hasProviderRequest}
                    onDownload={downloadProviderRequest}
                    onNewChat={props.sessionKey ? null : startNewChat}
                    headerActions={headerActions}
                    interview={thread.interview}
                    forgetMe={forgetMe}
                  />
                  <MessageList
                    className="smarter-chat-message-list"
                    scrollBehavior="auto"
                    typingIndicator={isTyping && !isThread ? <TypingIndicator content={typingText} /> : null}
                  >
                    <Conversation
                      config={config}
                      configError={configError}
                      thread={thread}
                      feedback={feedback}
                      prompt={prompt}
                      assistant={assistant}
                      assistantAvatarUrl={assistantAvatarUrl}
                      userAvatarUrl={userAvatarUrl}
                      onVote={(messageId, vote) => void feedback.saveVote(messageId, vote, prompt.switchUser)}
                      onAnswer={(choice, answer) => {
                        // a side-by-side pair's pick is feedback, which starts no prompt.
                        if (choice.side_by_side) {
                          void feedback.savePick(choice, answer, thread.replaceChoice, prompt.switchUser);
                        } else {
                          void prompt.answerChoice(choice, answer);
                        }
                      }}
                      onDecision={(decision) => void prompt.answerConfirmation(decision)}
                    />
                  </MessageList>
                  <MessageBox
                    as={MessageInput}
                    microphone={microphone}
                    attachments={attachments}
                    onSendFiles={canSendFiles ? sendFiles : null}
                    notice={messageNotice}
                    disabled={!isReady || waitsForApprover}
                  >
                    <MessageInput
                      placeholder={llmclient?.app_placeholder ?? ""}
                      value={draft}
                      onChange={handleChange}
                      onSend={handleSend}
                      sendDisabled={attachments.isBusy || (!draftHasText && !canSendFiles)}
                      onAttachClick={() => fileInputRef.current?.click()}
                      // attachments are on unless the LLMClient turns them off: a platform that doesn't send the
                      // field has them on by default too.
                      attachButton={attachments.available || llmclient?.app_file_attachment !== false}
                      // a tool call that waits for an approver takes no new message until it is decided or cancelled.
                      disabled={!isReady || waitsForApprover}
                      fancyScroll={false}
                      onPaste={handlePaste}
                    />
                  </MessageBox>
                </ChatContainer>
              </MainContainer>
            </ErrorBoundary>
            <input
              type="file"
              // the platform reads nearly every kind of file, and says so of one that it can't.
              accept={attachments.available ? undefined : ".py,.txt,.md,.json,.yaml,.yml,.csv"}
              multiple={attachments.available}
              aria-label={gettext("Attach a file")}
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default SmarterChat;
