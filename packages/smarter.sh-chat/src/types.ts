/**
 * Types for Smarter Chat: its props, its messages, and the data that the Smarter api returns.
 *
 * The api's types are generated from the contract's JSON Schema (contract/chat-contract.schema.json,
 * which the Smarter backend generates from smarter.apps.backoffice.prompt.contract.models) into contract.gen.ts.
 * They describe the fields that Smarter Chat reads. The api returns more, which onConfig passes on as is.
 */
import type { ReactNode } from "react";

import type * as Contract from "./contract.gen";
import type { MessageDirection, SenderRole } from "./lib/enums";

export type { Contract };

/** A message in the format of the OpenAI chat completion api, as the backend stores and returns them. */
export type ApiMessage = Contract.PromptChatApiMessage;

/** A file that the person attached to a message. */
export type Attachment = Contract.PromptChatApiAttachment;

/** A message in the chat thread. */
export interface ChatMessage {
  /** The message's text, as html, for display. */
  message: string;
  /** The message's text, as sent to the api. */
  content: ApiMessage["content"];
  direction: MessageDirection;
  sender: SenderRole | string;
  sentTime: string;
  /** When the message was added to the conversation, in ISO 8601, if that is known: see lib/transcript.ts. */
  sentAt?: string;
  /** false for messages that are part of the thread, but not displayed, e.g. the backend's in production mode. */
  display: boolean;
  /** The api's original message, whose other fields (e.g. tool_calls) are sent back to the api. */
  originalMessage?: ApiMessage;
  /** The files that the person has just sent the message with. A restored message's are in its originalMessage. */
  attachments?: Attachment[];
  /**
   * true for a message that is displayed only in sandbox mode, as the backend's own messages are,
   * although its sender isn't the backend, e.g. an assistant's tool calls.
   */
  metadata?: boolean;
  /** true for a message that introduces a new session: the welcome, and the example prompts. */
  isWelcome?: boolean;
}

/** The LLMClient, in the configuration. */
export type LLMClientConfig = Contract.PromptChatApiLLMClient;

/** @deprecated Use LLMClientConfig. Version 2 of the contract calls the LLMClient "llmclient", not "chatbot". */
export type ChatbotConfig = LLMClientConfig;

/** The chat session's history. Only chat_history is returned to clients that can't read the LLMClient. */
export type ChatHistory = Contract.PromptChatApiHistory;

/**
 * The chat session's conversation, as the request body that Smarter sends to the LLM provider, without Smarter's own
 * messages and fields. A workbench prompt's result includes it: see PromptResult in lib/api.ts.
 */
export type ProviderRequest = Contract.PromptChatApiProviderRequest;

/** The LLMClient's state. */
export type ChatMetaData = Contract.PromptChatApiMetaData;

/**
 * An MCP tool call that the prompt paused for, until the user allows or denies it: the result's confirmation. The
 * MCPClient's requireConfirmation and confirmDestructive say which of its tools wait.
 */
export type ToolConfirmation = Contract.PromptChatApiToolConfirmation;

/** The user's answer to a ToolConfirmation, which the next prompt sends as its confirmation. */
export type ToolDecision = Contract.PromptChatApiToolDecision;

/**
 * A question that the LLM asks, with options to pick from: a pair of things to compare, or a multiple choice question.
 * The LLM decides when to ask one.
 */
export type ContentChoice = Contract.PromptChatApiContentChoice;
export type ContentChoiceOption = Contract.PromptChatApiContentChoiceOption;

/** A person's answer to a ContentChoice, which the next prompt sends with their message. */
export type ContentChoiceAnswer = Contract.PromptChatApiContentChoiceAnswer;

/**
 * How far a person is through the LLMClient's Interview, a survey, a quiz, an order or another of its modes, which the
 * chat holds before it chats freely: its manifest's spec.config.interview.
 */
export type InterviewProgress = Contract.PromptChatApiInterviewProgress;

/** The mode of an Interview: what it is for, e.g. a survey or an order. */
export type InterviewMode = InterviewProgress["mode"];

/** The cart of an order Interview that takes its items from a Catalog, which the LLM fills as the person orders. */
export type InterviewCart = Contract.PromptChatApiCart;

/** One line of a cart: an item, how many, the options picked, and its price. */
export type InterviewCartLine = Contract.PromptChatApiCartLine;

/** How people say whether they like the LLM's messages: the LLMClient manifest's spec.config.feedback. */
export type FeedbackSettings = Contract.PromptChatApiFeedbackSettings;

/** A person's vote on one of the LLM's messages. */
export type FeedbackVote = Contract.PromptChatApiFeedback["vote"] & string;

/**
 * The LLMClient's configuration, from its config api, in version 2 of the contract. A version 1
 * configuration, from an older Smarter platform, is converted to it. See lib/api.ts.
 */
export type ChatConfig = Contract.PromptChatApiConfig & {
  /**
   * @deprecated Use llmclient. Version 2 of the contract calls the LLMClient "llmclient". This is a
   * read-only alias of it, for code written for version 1, which is not enumerable, so it is never
   * serialized or displayed.
   */
  readonly chatbot: LLMClientConfig;
};

/** A cookie that Smarter Chat reads, and possibly sets. */
export interface CookieMeta {
  name: string;
  /** milliseconds, for cookies that Smarter Chat sets. */
  expiration: number | null;
  /** The domain that the page's hostname must be in for the cookie to be read. */
  domain: string;
  /** A value to use instead of the cookie's. */
  value: string | null;
  /** The path that Smarter Chat sets the cookie for. Empty or missing means the page's path. */
  path?: string | null;
}

export interface ChatCookies {
  csrfCookie: CookieMeta;
  sessionCookie: CookieMeta;
  debugCookie: CookieMeta;
  /** The visitor's random id, which the chat keeps only with the page's profileConsent. See lib/visitor.ts. */
  visitorCookie: CookieMeta;
}

/**
 * Returns the token of the page's signed-in user, a JSON Web Token that the page's backend or its identity provider
 * issued, or null if nobody is signed in. The chat calls it before each request. refresh is true after the platform
 * refused the last token, e.g. because it has expired: return a new one.
 */
export type UserTokenGetter = (options: { refresh: boolean }) => string | null | Promise<string | null>;

/** Who is calling the api, sent as the X-Smarter-* request headers. */
export interface ClientContext {
  smarterClient: string;
  smarterClientVersion: string;
  smarterRequestId?: string;
  /** An optional Smarter api key, sent as "Authorization: Token <apiKey>". */
  apiKey?: string | null;
  /** Returns the token of the page's signed-in user, sent as X-Smarter-User-Token. */
  getUserToken?: UserTokenGetter | null;
  /** The visitor's random id, sent as X-Smarter-Visitor, if the page says that they agreed to a profile. */
  visitorId?: string | null;
  /** Sends the requests in place of the browser's fetch(). */
  fetch?: typeof globalThis.fetch | null;
}

export interface SmarterChatProps {
  /** The url of the LLMClient's api. example: https://smarter.3141-5926-5359.beta.api.smarter.sh/ */
  apiUrl: string;
  /** An optional Smarter api key, for LLMClients that require authentication. */
  apiKey?: string | null;
  /**
   * Returns the token of the page's signed-in user, or null if nobody is signed in, for an LLMClient whose manifest
   * has spec.config.authentication. Each user then has chat sessions of their own, on every device. When another user
   * signs in, or the user signs out, remount the chat, e.g. with key={user.id}, so that it shows the right session at
   * once. Otherwise it does when it next sends a message.
   */
  getUserToken?: UserTokenGetter | null;
  /**
   * Sends every request of the chat to the platform, in place of the browser's fetch(), whose parameters and result it
   * has. It is for a page that can't send them itself, e.g. a webview of VS Code, whose extension does and adds the api
   * key, so that the page never holds it. The response's body may be a stream.
   */
  fetch?: typeof globalThis.fetch | null;
  /**
   * Whether the person agreed to let the LLMClient learn what they like, from their likes and dislikes, for an
   * LLMClient whose manifest has spec.config.profile. Ask them first, in whatever way suits your site, and pass their
   * answer. The chat then sends a random id that it keeps in a cookie, and offers a "Forget me" button. False by
   * default: without it, nobody is profiled, signed in or not.
   */
  profileConsent?: boolean;
  /**
   * Show the Sandbox / Production mode switch, which shows and hides the thread's metadata messages (Smarter's
   * system, tool and meta data messages), and start in sandbox mode.
   */
  toggleMetadata?: boolean;
  /**
   * How the conversation looks: chat bubbles, or a thread, for an assistant that works with tools. A thread is one column
   * with the time of each message, and lists each of the assistant's steps, i.e. its tool calls, which open to show what
   * went in and what came out. It takes the page's colors.
   */
  layout?: "bubbles" | "thread";
  /** What the page shows beside the chat's name, e.g. the model that answers. */
  headerInfo?: ReactNode;
  /** The name of Django's CSRF cookie. */
  csrfCookieName?: string;
  /** Django's CSRF token, when the page cannot read the CSRF cookie. */
  csrftoken?: string | null;
  /** The name of the cookie in which Smarter Chat saves the debug mode. */
  debugCookieName?: string;
  debugCookieExpiration?: number;
  /** Log to the browser console. */
  debugMode?: boolean;
  /** The name of the cookie in which Smarter Chat saves the chat session's key. */
  sessionCookieName?: string;
  sessionCookieExpiration?: number;
  /**
   * The key of the chat session to show, for a page that keeps its own list of conversations, e.g. one for each
   * project. The chat stays in that session: it neither reads nor saves the session's cookie, and it has no "Start a new
   * chat" button. To show another session, remount the chat, e.g. with key={sessionKey}.
   */
  sessionKey?: string | null;
  /**
   * The path of the session and debug cookies. By default, the page's path, so that each page has its own chat
   * session. "/" keeps one chat session as the visitor moves from page to page of a website.
   */
  cookiePath?: string | null;
  /** @deprecated Not used. Django's session cookie is sent with each request, as is. */
  authSessionCookieName?: string;
  /** The domain whose cookies Smarter Chat reads. example: platform.smarter.sh */
  cookieDomain?: string;
  /** A unique id of the page request, sent as the X-Smarter-RequestId header. */
  smarterRequestId?: string;
  /**
   * Display the progress of a running prompt, e.g. its tool calls, which the prompt api streams as
   * Server-Sent Events. Servers that don't stream answer as before.
   */
  streamProgress?: boolean;
  /**
   * While a prompt takes more than a few seconds, reply with a bubble of silly banter, e.g. "Hang on while I
   * flabberjabber the doohickey…", until the answer arrives. True by default. The typing indicator shows either way.
   */
  banter?: boolean;
  /**
   * The language of the chat's own text, e.g. its buttons' labels, as a language tag: "en", "es" or "fr", or a
   * regional variant of one, e.g. "es-MX", which gets its generic language. By default, the page's (the lang
   * attribute of its <html> element), or else the browser's. Other languages get English.
   */
  language?: string | null;
  /**
   * Fetch the configuration's diagnostic parts too, e.g. the chat session's tool calls, which are costly for the
   * platform to build, and fetch them again after each prompt. The platform sends them only to a user who may read
   * the LLMClient. onConfig receives them.
   */
  verbose?: boolean;
  /** Reload the configuration when this changes, e.g. after the page changed the LLMClient's manifest. */
  reloadKey?: number | string;
  /**
   * Read the session's history again, and display it, when this changes: the page learned that the platform wrote in the
   * session by itself, e.g. an assistant that reports what its background work did. The chat waits until no prompt of
   * its own runs, and leaves what the person is typing as it is.
   */
  historyKey?: number | string;
  /** Buttons that the page adds to the chat's header, after its own. See HeaderButton. */
  headerActions?: ReactNode;
  /** What the page says above the message box, e.g. a hint for a new user. */
  messageNotice?: ReactNode;
  /** Called with the configuration each time it loads: at the start of a chat, and with verbose, after each prompt. */
  onConfig?: (config: ChatConfig) => void;
  /** Called when the user starts a new chat, whose session has a new key. */
  onNewChat?: () => void;
  /** Called with whether the chat is in sandbox mode (true) or production mode, when it starts and when it changes. */
  onModeChange?: (sandbox: boolean) => void;
}
