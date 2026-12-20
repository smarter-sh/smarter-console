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
 * multiple choice question. It is displayed
 * in the thread, and the person's answer is their next message. A message that they type instead skips the question. See
 * components/ContentChoice.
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
 */
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import {
  Avatar,
  Button,
  ChatContainer,
  ConversationHeader,
  MainContainer,
  Message,
  MessageInput,
  MessageList,
  TypingIndicator,
} from "@chatscope/chat-ui-kit-react";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import { DEFAULT_COOKIE_EXPIRATION, loggerPrefix, projectName, projectVersion } from "@/const";
import {
  fetchConfig,
  fetchPrompt,
  fetchProviderRequest,
  saveConfigCookies,
  sendFeedback,
  type PromptProgressEvent,
} from "@/lib/api";
import { answerText, isContentChoice, settleChoices } from "@/lib/contentChoice";
import { BANTER_DELAY_MS, BANTER_INTERVAL_MS, idleBanter } from "@/lib/banter";
import { copyCodeBlock, toggleCodeBlock } from "@/lib/code";
import { downloadMedia, providerRequestFilename, saveJson, toggleSvgCode } from "@/lib/media";
import { pastePlainText } from "@/lib/paste";
import { activateLanguage, gettext, interpolate, ngettext, pgettext } from "@/lib/i18n";
import { renderMermaidDiagrams, toggleMermaidDiagram } from "@/lib/mermaid";
import { cookieMetaFactory, setCookie } from "@/lib/cookie";
import { UserChangedError } from "@/lib/userToken";
import { MetadataRolesEnum, SenderRoleEnum } from "@/lib/enums";
import { safeImageUrl, styleVariables, useGoogleFont } from "@/lib/styles";
import {
  chatInit,
  chatMessages2RequestMessages,
  isMetadataMessage,
  messageFactory,
  replaceBrokenImage,
  sanitizeInput,
  sizeUnsizedImage,
  toggleMetadataMessages,
} from "@/lib/messages";
import type {
  ChatConfig,
  ChatCookies,
  ChatMessage,
  ClientContext,
  ContentChoice as ContentChoiceType,
  ContentChoiceAnswer,
  FeedbackVote,
  SmarterChatProps,
  ToolConfirmation as ToolConfirmationType,
  ToolDecision,
} from "@/types";
import AppTitle from "@/components/AppTitle";
import ContentChoice from "@/components/ContentChoice";
import MessageFeedback from "@/components/MessageFeedback";
import ToolConfirmation from "@/components/ToolConfirmation";
import ErrorBoundary from "@/components/ErrorBoundary";
import {
  BanterSparkleIcon,
  DownloadRequestIcon,
  NewChatIcon,
  ProductionIcon,
  SandboxIcon,
} from "@/components/SmarterChat/icons";
import "@/components/SmarterChat/styles.css";

/** The css class of a message, by its sender. An assistant's tool calls look like the tools' responses. */
function messageClassName({ sender, metadata }: ChatMessage): string {
  if (sender === SenderRoleEnum.SMARTER) return "smarter-message";
  if (sender === SenderRoleEnum.SMARTER_ERROR) return "smarter-error-message";
  if (sender === SenderRoleEnum.TOOL || sender === SenderRoleEnum.SYSTEM || metadata) return "system-message";
  return "";
}

/** The questions with options that the LLM asked in the session, from its configuration. */
function choicesOf(config: ChatConfig): ContentChoiceType[] {
  return (config.history?.content_choices ?? [])
    .map(({ smarter_content_choice: choice }) => choice)
    .filter((choice) => isContentChoice(choice));
}

/** A step of the running prompt, as a chat message, which is never sent to the api. */
function progressMessage(event: PromptProgressEvent) {
  return messageFactory(event.message, SenderRoleEnum.SMARTER).message;
}

function SmarterChat({
  apiUrl,
  apiKey = null,
  getUserToken = null,
  toggleMetadata = false,
  csrfCookieName = "csrftoken",
  csrftoken = null,
  debugCookieName = "debug",
  debugCookieExpiration = DEFAULT_COOKIE_EXPIRATION,
  debugMode = false,
  sessionCookieName = "session_key",
  sessionCookieExpiration = DEFAULT_COOKIE_EXPIRATION,
  cookiePath = null,
  cookieDomain = "",
  smarterRequestId = "",
  streamProgress = true,
  language = null,
  verbose = false,
  reloadKey,
  headerActions = null,
  onConfig,
  onNewChat,
  onModeChange,
}: SmarterChatProps) {
  // before anything below translates a message. See lib/i18n.tsx.
  const activeLanguage = activateLanguage(language);
  const [config, setConfig] = useState<ChatConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // sandbox mode, which displays the backend's own messages, is where the mode toggle is. Without it,
  // e.g. on a page that embeds the chat, the thread is the conversation, as the LLMClient's users see it.
  const [showMetadata, setShowMetadata] = useState(toggleMetadata);
  const [isTyping, setIsTyping] = useState(false);
  // the MCP tool call that the last prompt paused for, until the user allows or denies it.
  const [confirmation, setConfirmation] = useState<ToolConfirmationType | null>(null);
  // the LLM's questions that have options to pick from, the last of which may wait for the person's answer.
  const [choices, setChoices] = useState<ContentChoiceType[]>([]);
  // the person's likes and dislikes, by the messages' ids.
  const [votes, setVotes] = useState<Record<string, FeedbackVote | null>>({});
  // the message whose vote is being saved, and the one whose vote couldn't be.
  const [savingVote, setSavingVote] = useState<string | null>(null);
  const [failedVote, setFailedVote] = useState<string | null>(null);
  // while the provider request downloads, its button is disabled.
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState<PromptProgressEvent[]>([]);
  // the assistant's bubble of idle banter, while a prompt runs. It's never part of the thread, nor sent to the api.
  // See lib/banter.ts.
  const [banter, setBanter] = useState<string | null>(null);
  // the urls of the styles' logo and avatars that failed to load, which are then not displayed.
  const [brokenImages, setBrokenImages] = useState<ReadonlySet<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatAppRef = useRef<HTMLDivElement>(null);
  // whether the configuration's diagnostic parts are current: fetched with verbose, and since the last prompt.
  const [configVerbose, setConfigVerbose] = useState(false);
  // the latest configuration request. An earlier one's response, which arrives later, is ignored.
  const configRequest = useRef(0);
  // the session that the platform gave the chat, for its LLMClient's api url, which every later request sends, and the
  // page's signed-in user, whose session it is.
  const chatSession = useRef<{ apiUrl: string; sessionKey: string; user: string | null } | null>(null);
  // the page's latest getUserToken, which may be a new function each time the page renders.
  const userTokenGetter = useRef(getUserToken);
  useLayoutEffect(() => {
    userTokenGetter.current = getUserToken;
  }, [getUserToken]);
  const hasUsers = !!getUserToken;

  // the path of the page that the chat opened on. In a single-page app, a configuration that arrives after the user
  // has left for another page must still save its cookie for the chat's page, not for the one in the address bar.
  const [pagePath] = useState(() => window.location.pathname);
  const sessionCookiePath = cookiePath || pagePath;
  const cookies: ChatCookies = useMemo(
    () => ({
      // Django's CSRF cookie. Read, never set.
      csrfCookie: cookieMetaFactory(csrfCookieName, null, cookieDomain, csrftoken),
      // the chat session's key, per page path (or cookiePath), so that each LLMClient has its own chat session.
      sessionCookie: cookieMetaFactory(
        sessionCookieName,
        sessionCookieExpiration,
        cookieDomain,
        null,
        sessionCookiePath,
      ),
      debugCookie: cookieMetaFactory(debugCookieName, debugCookieExpiration, cookieDomain, null, sessionCookiePath),
    }),
    [
      csrfCookieName,
      csrftoken,
      cookieDomain,
      sessionCookieName,
      sessionCookieExpiration,
      sessionCookiePath,
      debugCookieName,
      debugCookieExpiration,
    ],
  );
  const context: ClientContext = useMemo(
    () => ({
      smarterClient: projectName,
      smarterClientVersion: projectVersion,
      smarterRequestId,
      apiKey,
      getUserToken: hasUsers ? (options) => userTokenGetter.current?.(options) ?? null : null,
    }),
    [smarterRequestId, apiKey, hasUsers],
  );
  const debug = useCallback(
    (...args: unknown[]) => {
      if (debugMode || config?.debug_mode) console.log(loggerPrefix, ...args);
    },
    [debugMode, config?.debug_mode],
  );

  /**
   * (Re)loads the configuration, which includes the chat session's history, and, with verbose, its diagnostic parts.
   * With newSession, it is a new session's, even if the signed-in user has another one.
   */
  const refreshConfig = useCallback(
    async (newSession = false) => {
      const request = ++configRequest.current;
      // a refresh keeps the chat's session. Only the first configuration, and a new chat's, resume the cookie's.
      const current = chatSession.current;
      const sessionKey = current?.apiUrl === apiUrl ? current.sessionKey : null;
      const { config: newConfig, user } = await fetchConfig(apiUrl, cookies, context, verbose, sessionKey, newSession);
      if (request === configRequest.current) {
        // only the configuration that the chat keeps names the session in the cookie. An earlier request's, which
        // started a session of its own, e.g. React's second mount in development, would otherwise overwrite it when
        // its response arrives last, and the chat would resume that empty session on the next visit.
        saveConfigCookies(cookies, newConfig);
        chatSession.current = { apiUrl, sessionKey: newConfig.session_key, user };
        setConfig(newConfig);
        setConfigVerbose(verbose);
      }
      return newConfig;
    },
    [apiUrl, cookies, context, verbose],
  );

  useEffect(() => {
    // the page asks for the configuration's diagnostic parts: fetch them, unless they're current.
    if (!verbose || !config || configVerbose) return;
    refreshConfig().catch((error) => console.error(`${loggerPrefix} Failed to refresh:`, error));
  }, [verbose, config, configVerbose, refreshConfig]);

  // the page asks for the configuration again, e.g. after it changed the LLMClient's manifest.
  const previousReloadKey = useRef(reloadKey);
  useEffect(() => {
    if (reloadKey === previousReloadKey.current) return;
    previousReloadKey.current = reloadKey;
    refreshConfig().catch((error) => console.error(`${loggerPrefix} Failed to refresh:`, error));
  }, [reloadKey, refreshConfig]);

  // the page follows the configuration, and the mode.
  useEffect(() => {
    if (config) onConfig?.(config);
  }, [config, onConfig]);
  useEffect(() => {
    onModeChange?.(showMetadata);
  }, [showMetadata, onModeChange]);

  /** Starts, or restores, the chat session. Resolves to its configuration and thread, or null if it failed. */
  const startChat = useCallback(
    async (newSession = false) => {
      try {
        setConfigError(null);
        const newConfig = await refreshConfig(newSession);
        const llmclient = newConfig.llmclient;
        const thread = chatInit(
          llmclient.app_welcome_message ?? "",
          llmclient.default_system_role ?? "",
          llmclient.app_example_prompts,
          newConfig.history?.chat_history,
        );
        setMessages(toggleMetadataMessages(thread, toggleMetadata, MetadataRolesEnum));
        setShowMetadata(toggleMetadata);
        setIsTyping(false);
        setConfirmation(null);
        setChoices(choicesOf(newConfig));
        setVotes(
          Object.fromEntries(
            (newConfig.history?.feedback ?? []).map(({ smarter_feedback: { smarter_message_id, vote } }) => [
              smarter_message_id,
              vote,
            ]),
          ),
        );
        setFailedVote(null);
        debug("chat started", newConfig);
        return { config: newConfig, thread };
      } catch (error) {
        console.error(`${loggerPrefix} Failed to fetch the configuration:`, error);
        setConfigError(error instanceof Error ? error.message : String(error));
        return null;
      }
    },
    [refreshConfig, debug, toggleMetadata],
  );

  useEffect(() => {
    // the first render. startChat() sets state only once the configuration arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void startChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl]);

  useEffect(() => {
    // @chatscope's message input is a contenteditable div, without a role or a name.
    const editor = chatAppRef.current?.querySelector(".cs-message-input__content-editor");
    editor?.setAttribute("role", "textbox");
    editor?.setAttribute("aria-multiline", "true");
    editor?.setAttribute("aria-label", gettext("Message"));
    // a message in a right-to-left language, e.g. Arabic or Hebrew, is typed right to left.
    editor?.setAttribute("dir", "auto");
  }, [activeLanguage]);

  useEffect(() => {
    // messages are html strings, so their code blocks' copy and expand buttons, their diagrams' and svg
    // images' code buttons, and their media's download buttons, are handled here. See lib/code.ts,
    // lib/mermaid.ts and lib/media.ts.
    const chatApp = chatAppRef.current;
    const handleClick = (event: MouseEvent) =>
      copyCodeBlock(event.target) ||
      toggleCodeBlock(event.target) ||
      toggleMermaidDiagram(event.target) ||
      toggleSvgCode(event.target) ||
      downloadMedia(event.target);
    chatApp?.addEventListener("click", handleClick);
    return () => chatApp?.removeEventListener("click", handleClick);
  }, []);

  useEffect(() => {
    // a logo or avatar whose image fails to load is hidden, rather than displayed as a broken image,
    // and a message's image is replaced with its description. Errors don't bubble, so they're
    // listened to as they are captured.
    const chatApp = chatAppRef.current;
    const handleError = (event: Event) => {
      if (replaceBrokenImage(event.target)) return;
      const image = event.target;
      if (!(image instanceof HTMLImageElement) || !image.closest(".cs-avatar")) return;
      const src = image.getAttribute("src") ?? "";
      setBrokenImages((previous) => (previous.has(src) ? previous : new Set(previous).add(src)));
    };
    // a message's image without a size of its own, e.g. an svg with only a viewBox, is given one.
    const handleLoad = (event: Event) => sizeUnsizedImage(event.target);
    chatApp?.addEventListener("error", handleError, true);
    chatApp?.addEventListener("load", handleLoad, true);
    return () => {
      chatApp?.removeEventListener("error", handleError, true);
      chatApp?.removeEventListener("load", handleLoad, true);
    };
  }, []);

  useLayoutEffect(() => {
    // mermaid code blocks are displayed as diagrams once they are in the page. A diagram that was
    // displayed before is cached, and replaces its code before the browser paints. See lib/mermaid.ts.
    void renderMermaidDiagrams(chatAppRef.current);
  }, [messages, choices, showMetadata]);

  const handleNewChat = () => {
    setCookie(cookies.sessionCookie, "");
    chatSession.current = null;
    setConfig(null);
    onNewChat?.();
    void startChat(true);
  };

  /**
   * The page's user has changed: leaves the last user's chat, and starts, or restores, this one's. A message that the
   * new user has typed is sent in it.
   */
  async function switchUser(text?: string) {
    chatSession.current = null;
    setConfig(null);
    setMessages([]);
    const chat = await startChat();
    if (!chat || !text) return;
    await runPrompt([...chat.thread, messageFactory(text, SenderRoleEnum.USER)], { chatConfig: chat.config });
  }

  // while a prompt runs, its first line of banter after BANTER_DELAY_MS, then a new one every BANTER_INTERVAL_MS,
  // whatever its progress events. runPrompt() removes the bubble when the prompt finishes.
  useEffect(() => {
    if (!isTyping) return undefined;
    let interval: ReturnType<typeof setInterval> | undefined;
    const delay = setTimeout(() => {
      setBanter(idleBanter());
      interval = setInterval(() => setBanter(idleBanter()), BANTER_INTERVAL_MS);
    }, BANTER_DELAY_MS);
    return () => {
      clearTimeout(delay);
      clearInterval(interval);
    };
  }, [isTyping]);

  /** Switches to sandbox mode (show) or production mode. The current mode's option does nothing. */
  const handleMode = (show: boolean) => {
    if (show === showMetadata) return;
    setShowMetadata(show);
    setMessages((previous) => toggleMetadataMessages(previous, show, MetadataRolesEnum));
  };

  /**
   * Downloads the conversation as the JSON request that Smarter sends to the LLM provider. A failure is displayed in
   * the thread, as a failed prompt is.
   */
  async function downloadProviderRequest() {
    setIsDownloading(true);
    try {
      const request = await fetchProviderRequest(apiUrl, cookies, context, config);
      saveJson(request, providerRequestFilename(config?.llmclient.name));
      debug("provider request downloaded", request);
    } catch (error) {
      console.error(`${loggerPrefix} Provider request failed:`, error);
      const errorText = error instanceof Error ? error.message : String(error);
      setMessages((previous) => [...previous, messageFactory(errorText, SenderRoleEnum.SMARTER_ERROR)]);
    } finally {
      setIsDownloading(false);
    }
  }

  /** Sends the thread, with the user's new message, to the prompt api. A tool call that waits is declined. */
  async function sendMessage(text: string) {
    const thread = [...messages, messageFactory(text, SenderRoleEnum.USER)];
    await runPrompt(thread, { text });
  }

  /** Saves the person's vote on one of the LLM's messages, or withdraws it. One that can't be saved is undone. */
  async function saveVote(messageId: string, vote: FeedbackVote | null) {
    if (!config || savingVote) return;
    const previousVote = votes[messageId] ?? null;
    setVotes((previous) => ({ ...previous, [messageId]: vote }));
    setSavingVote(messageId);
    setFailedVote(null);
    try {
      await sendFeedback(apiUrl, cookies, context, config, messageId, vote, chatSession.current?.user ?? null);
    } catch (error) {
      if (error instanceof UserChangedError) {
        await switchUser();
        return;
      }
      console.error(`${loggerPrefix} Feedback failed:`, error);
      setVotes((previous) => ({ ...previous, [messageId]: previousVote }));
      setFailedVote(messageId);
    } finally {
      setSavingVote(null);
    }
  }

  /** Asks the platform which of the LLM's questions still waits, after an answer to one failed. */
  async function restoreChoices() {
    try {
      setChoices(choicesOf(await refreshConfig()));
    } catch (error) {
      console.error(`${loggerPrefix} Failed to refresh:`, error);
    }
  }

  /** Answers the tool call that the last prompt paused for, which continues that prompt. */
  async function answerConfirmation(decision: ToolDecision) {
    debug("tool call confirmation", decision);
    await runPrompt(messages, { decision });
  }

  /** Answers the LLM's question, with a message that says in words what the person picked. */
  async function answerChoice(choice: ContentChoiceType, answer: ContentChoiceAnswer) {
    debug("answer", answer);
    const thread = [...messages, messageFactory(answerText(choice, answer), SenderRoleEnum.USER)];
    await runPrompt(thread, { answer });
  }

  /**
   * Sends a prompt, and adds its messages to the thread.
   *
   * @param thread The thread, with the user's new message.
   * @param options.decision The user's answer to the tool call that the last prompt paused for.
   * @param options.answer The user's answer to the question that the last prompt ended with, which their message says too.
   * @param options.text The new message, which is sent again in their own chat if the page's user has changed.
   * @param options.chatConfig The chat's configuration, if it has only just loaded.
   */
  async function runPrompt(
    thread: ChatMessage[],
    {
      decision,
      answer,
      text,
      chatConfig = config,
    }: { decision?: ToolDecision; answer?: ContentChoiceAnswer; text?: string; chatConfig?: ChatConfig | null },
  ) {
    if (!chatConfig) return;
    setMessages(thread);
    setConfirmation(null);
    setChoices((previous) => settleChoices(previous, answer));
    setIsTyping(true);
    setProgress([]);
    const onProgress = streamProgress
      ? (event: PromptProgressEvent) => {
          debug("prompt progress", event);
          setProgress((previous) => [...previous, event]);
        }
      : undefined;
    try {
      const requestMessages = chatMessages2RequestMessages(thread);
      const user = chatSession.current?.user ?? null;
      const result = await fetchPrompt(
        chatConfig,
        requestMessages,
        cookies,
        context,
        onProgress,
        decision,
        user,
        answer,
      );
      const responseMessages = result.messages.map((message) => {
        const chatMessage = messageFactory(message.content, message.role, message);
        const hidden = isMetadataMessage(chatMessage, MetadataRolesEnum) && !showMetadata;
        return hidden ? { ...chatMessage, display: false } : chatMessage;
      });
      setMessages((previous) => [...previous, ...responseMessages]);
      setConfirmation(result.confirmation ?? null);
      const { contentChoice } = result;
      if (contentChoice) setChoices((previous) => [...previous, contentChoice]);
      // the platform may not have taken the answer, and then the question still waits for one.
      if (answer && result.error) await restoreChoices();
      debug("prompt response", result);
      // the prompt changed the session's history: its tool calls, if the page asks for them, or else
      // when it next does.
      if (verbose) {
        await refreshConfig().catch((error) => console.error(`${loggerPrefix} Failed to refresh:`, error));
      } else {
        setConfigVerbose(false);
      }
    } catch (error) {
      if (error instanceof UserChangedError) {
        debug("the page's user has changed");
        await switchUser(text);
        return;
      }
      console.error(`${loggerPrefix} Prompt failed:`, error);
      const errorText = error instanceof Error ? error.message : String(error);
      setMessages((previous) => [...previous, messageFactory(errorText, SenderRoleEnum.SMARTER_ERROR)]);
      if (answer) await restoreChoices();
    } finally {
      setIsTyping(false);
      setProgress([]);
      setBanter(null);
    }
  }

  // MessageInput passes its html, text content and inner text. The text has no html.
  const handleSend = (innerHtml: string, textContent: string, innerText: string) => {
    const text = innerText ?? textContent ?? sanitizeInput(innerHtml);
    if (!text.trim()) return;
    void sendMessage(text);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    file.text().then((text) => void sendMessage(text));
    event.target.value = "";
  };

  const llmclient = config?.llmclient;
  const isReady = !!config;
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

  const assistant = llmclient?.app_assistant ?? gettext("Assistant");

  /** The avatar beside a message: the assistant's, or the user's, if the styles have one. */
  function messageAvatar(message: ChatMessage) {
    if (message.sender === SenderRoleEnum.ASSISTANT && assistantAvatarUrl) {
      return <Avatar src={assistantAvatarUrl} name={assistant} />;
    }
    if (message.sender === SenderRoleEnum.USER && userAvatarUrl) {
      return <Avatar src={userAvatarUrl} name={gettext("You")} />;
    }
    return null;
  }

  /** The like and dislike of one of the LLM's messages, if the LLMClient takes feedback, and the message has an id. */
  function messageFeedback(message: ChatMessage) {
    const settings = llmclient?.feedback;
    const messageId = message.originalMessage?.smarter_message_id;
    if (!settings?.buttons && !settings?.swipe) return null;
    if (!messageId || message.sender !== SenderRoleEnum.ASSISTANT || message.metadata) return null;
    return (
      <Message.Footer>
        <MessageFeedback
          settings={settings}
          vote={votes[messageId] ?? null}
          onVote={(vote) => void saveVote(messageId, vote)}
          disabled={savingVote === messageId}
          failed={failedVote === messageId}
        />
      </Message.Footer>
    );
  }

  /** The question that one of the LLM's messages asks, if it does. The message itself only calls a tool. */
  function messageChoice(message: ChatMessage) {
    const messageId = message.originalMessage?.smarter_message_id;
    const choice = messageId ? choices.find((each) => each.smarter_message_id === messageId) : undefined;
    if (!choice) return null;
    return (
      <Message
        className="smarter-chat-choice-message"
        model={{ type: "custom", sender: SenderRoleEnum.ASSISTANT, direction: "incoming", position: "single" }}
      >
        {messageAvatar(message)}
        <Message.CustomContent>
          <ContentChoice
            // a question that the platform restored starts over.
            key={choice.status}
            choice={choice}
            feedback={llmclient?.feedback}
            onAnswer={(answer) => void answerChoice(choice, answer)}
            disabled={!isReady || isTyping}
          />
        </Message.CustomContent>
      </Message>
    );
  }
  const currentStep = progress.at(-1)?.message;
  const typingText = currentStep
    ? // Translators: the assistant's name, and the current step of the running prompt, which is in English.
      interpolate(gettext("%(assistant)s: %(step)s"), { assistant, step: currentStep })
    : interpolate(gettext("%(assistant)s is typing"), { assistant });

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

  return (
    <div id="smarter_chat_component_container" className="SmarterChat" style={rootStyle}>
      <div className="smarter-chat-container">
        <div role="region" aria-label={gettext("Chat")} className="smarter-chat-app">
          <div className="chat-app" ref={chatAppRef}>
            <ErrorBoundary>
              <MainContainer style={{ width: "100%", height: "100%" }}>
                <ChatContainer className="smarter-chat-container-inner">
                  <ConversationHeader>
                    {logoUrl && isReady && (
                      <Avatar className="smarter-chat-logo" src={logoUrl} name={llmclient?.app_name ?? ""} />
                    )}
                    <ConversationHeader.Content userName={headerName} info={isReady ? info : ""} />
                    <ConversationHeader.Actions>
                      {toggleMetadata && (
                        <div role="group" aria-label={gettext("Chat mode")} className="smarter-chat-mode-toggle">
                          <Button
                            className="smarter-chat-toolbar-button smarter-chat-mode-option"
                            icon={<SandboxIcon />}
                            aria-pressed={showMetadata}
                            onClick={() => handleMode(true)}
                            title={gettext(
                              "Sandbox mode: Smarter's system, tool and meta data messages are displayed.",
                            )}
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
                            onClick={() => handleMode(false)}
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
                          onClick={() => void downloadProviderRequest()}
                          disabled={!isReady || isTyping || isDownloading}
                          title={gettext(
                            "Download this chat as the JSON request that Smarter sends to the LLM provider, for curl or the Prompt Passthrough.",
                          )}
                          aria-label={gettext("Download the LLM provider request")}
                        />
                      )}
                      <Button
                        className="smarter-chat-toolbar-button"
                        icon={<NewChatIcon />}
                        onClick={handleNewChat}
                        title={gettext("Start a new chat")}
                        aria-label={gettext("Start a new chat")}
                      />
                      {headerActions}
                    </ConversationHeader.Actions>
                  </ConversationHeader>
                  <MessageList
                    className="smarter-chat-message-list"
                    scrollBehavior="auto"
                    typingIndicator={isTyping ? <TypingIndicator content={typingText} /> : null}
                  >
                    {configError && (
                      <Message
                        className="smarter-error-message"
                        model={{
                          message: messageFactory(configError, SenderRoleEnum.SMARTER_ERROR).message,
                          direction: "incoming",
                          position: "single",
                          sender: SenderRoleEnum.SMARTER_ERROR,
                        }}
                      />
                    )}
                    {messages.map((message, index) => (
                      <Fragment key={index}>
                        {message.display ? (
                          <Message
                            className={messageClassName(message)}
                            model={{
                              message: message.message,
                              sentTime: message.sentTime,
                              sender: message.sender,
                              direction: message.direction,
                              position: "single",
                            }}
                          >
                            {messageAvatar(message)}
                            {messageFeedback(message)}
                          </Message>
                        ) : null}
                        {messageChoice(message)}
                      </Fragment>
                    ))}
                    {showMetadata &&
                      progress.map((event, index) => (
                        <Message
                          key={`progress-${index}`}
                          className={`smarter-progress-message ${
                            index === progress.length - 1
                              ? "smarter-progress-message-active"
                              : "smarter-progress-message-done"
                          }`}
                          model={{
                            message: progressMessage(event),
                            sender: SenderRoleEnum.SMARTER,
                            direction: "incoming",
                            position: "single",
                          }}
                        />
                      ))}
                    {confirmation && !isTyping && (
                      <Message
                        className="smarter-chat-confirmation-message"
                        model={{
                          type: "custom",
                          sender: SenderRoleEnum.SMARTER,
                          direction: "incoming",
                          position: "single",
                        }}
                      >
                        <Message.CustomContent>
                          <ToolConfirmation
                            confirmation={confirmation}
                            onDecision={(answer) => void answerConfirmation(answer)}
                            disabled={!isReady}
                          />
                        </Message.CustomContent>
                      </Message>
                    )}
                    {isTyping && banter && (
                      <Message
                        className="smarter-chat-banter-message"
                        model={{
                          type: "custom",
                          sender: SenderRoleEnum.ASSISTANT,
                          direction: "incoming",
                          position: "single",
                        }}
                      >
                        {assistantAvatarUrl ? <Avatar src={assistantAvatarUrl} name={assistant} /> : null}
                        <Message.CustomContent>
                          <span className="smarter-chat-banter" aria-live="polite">
                            <BanterSparkleIcon />
                            {banter}
                          </span>
                        </Message.CustomContent>
                      </Message>
                    )}
                  </MessageList>
                  <MessageInput
                    placeholder={llmclient?.app_placeholder ?? ""}
                    onSend={handleSend}
                    onAttachClick={() => fileInputRef.current?.click()}
                    attachButton={!!llmclient?.app_file_attachment}
                    disabled={!isReady}
                    fancyScroll={false}
                    // text copied from a chat bubble, e.g. an example prompt, pastes without the bubble's styles.
                    onPaste={pastePlainText}
                  />
                </ChatContainer>
              </MainContainer>
            </ErrorBoundary>
            <input
              type="file"
              accept=".py,.txt,.md,.json,.yaml,.yml,.csv"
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
