/**
 * The Smarter api calls of Smarter Chat: the LLMClient's configuration, and its prompts.
 *
 * Both are POSTs, with Django's CSRF token, and with the browser's cookies, so that the Smarter web
 * console's session authenticates them. Each response wraps its payload in "data". See:
 *
 * - smarter.apps.backoffice.prompt.views.detailviews.prompt_config_view.PromptConfigView: <apiUrl>config/
 * - smarter.apps.frontoffice.llmclient.api.v1.views.base: the LLMClient's prompt api, llmclient.url_llmclient.
 * - smarter.apps.backoffice.prompt.views.detailviews.prompt_feedback_view.PromptFeedbackView: <apiUrl>feedback/, a person's like
 *   or dislike of one of the LLM's messages.
 * - smarter.apps.backoffice.prompt.views.detailviews.prompt_transcription_view.PromptTranscriptionView: <apiUrl>transcription/,
 *   a recording from the microphone, turned into text.
 * - smarter.apps.backoffice.prompt.views.detailviews.prompt_attachment_view.PromptAttachmentView: <apiUrl>attachments/, the
 *   files that the person attaches to a message.
 *
 * The contract is versioned (see smarter.apps.backoffice.prompt.contract). Smarter Chat asks for version 2 with
 * "X-Smarter-Capabilities: chat-contract-v2", and reads version 1 from older platforms, which ignore
 * the header:
 *
 * - version 2: the configuration's LLMClient is "llmclient", and a prompt's response is
 *   data: {contract: 2, status, messages, completion}, with "error" beside it if the prompt failed. In the web
 *   console's workbench, it also has smarter_provider_request, which sandbox mode downloads.
 * - version 1: the LLMClient is "chatbot", with "url_chatbot", and a prompt's response is an AWS
 *   Lambda style response, whose body is a JSON string of the completion, with Smarter's own messages
 *   in body.smarter.messages. A failed prompt's body is {error: {status, message}, response}.
 *
 * Every other error is {error: {errorClass, description, status}}.
 *
 * A prompt can stream its progress, e.g. its tool calls and MCP server requests, as Server-Sent
 * Events: the request accepts text/event-stream, and the response is "progress" events, then a
 * "result" event with the same JSON as a non-streaming response. Servers that don't stream answer
 * with JSON, as before. See smarter.apps.backoffice.prompt.progress.
 */
import type {
  ApiMessage,
  Attachment,
  ChatConfig,
  ChatCookies,
  ClientContext,
  ContentChoice,
  ContentChoiceAnswer,
  InterviewProgress,
  Contract,
  FeedbackVote,
  LLMClientConfig,
  ProviderRequest,
  ToolConfirmation,
  ToolDecision,
} from "../types";
import { isContentChoice } from "./contentChoice";
import { isInterviewProgress } from "./interview";
import { getCookie, setCookie } from "./cookie";
import { SenderRoleEnum } from "./enums";
import { gettext, interpolate, ngettext } from "./i18n";
import { UNAUTHORIZED_ERROR_CLASS, USER_TOKEN_HEADER, UserChangedError, tokenUser, userToken } from "./userToken";
import { VISITOR_HEADER } from "./visitor";

const applicationJson = "application/json";
const textEventStream = "text/event-stream";

/** The capability with which Smarter Chat asks for version 2 of the contract. */
export const CHAT_CONTRACT_V2_CAPABILITY = "chat-contract-v2";
export const CHAT_CONTRACT_V2 = 2;

/** The capability with which Smarter Chat says that it displays the LLM's questions. See lib/contentChoice.ts. */
export const CONTENT_CHOICES_CAPABILITY = "content-choices";

export class SmarterApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "SmarterApiError";
    this.status = status;
  }
}

/** The result of a prompt: the messages to add to the thread, and the error, if it failed. */
export interface PromptResult {
  messages: ApiMessage[];
  error: string | null;
  /** The MCP tool call that the prompt paused for, until the user allows or denies it. Version 2 only. */
  confirmation?: ToolConfirmation | null;
  /** The question that the LLM asks instead of a reply, or the step of the LLMClient's Interview. Version 2 only. */
  contentChoice?: ContentChoice;
  /** How far the person is through the LLMClient's Interview, if the session started one. Version 2 only. */
  interview?: InterviewProgress;
  /** The conversation, as the request body that Smarter sends to the LLM provider. Version 2, in the workbench only. */
  providerRequest?: ProviderRequest;
}

/** A step of a prompt that is still running, e.g. a tool call. */
export interface PromptProgressEvent {
  /** e.g. llm_request, tool_requested, tool_responded, plugin_called, mcp_tool_called */
  type: string;
  /** A short, human-readable description of the step. */
  message: string;
  [key: string]: unknown;
}

/** The http status of a response, as errorMessage() reads it. */
type ResponseStatus = Pick<Response, "status" | "statusText">;

/** The url of an api endpoint, relative to apiUrl, with the chat session's key. */
export function urlFactory(apiUrl: string, endpoint: string | null, sessionKey: string | null): string {
  const base = apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`;
  const url = new URL(endpoint || "", new URL(base, window.location.href));
  if (sessionKey) {
    url.searchParams.append("session_key", sessionKey);
  }
  return url.toString();
}

/**
 * The request headers. Any custom header must also be in Django's CORS_ALLOW_HEADERS, in
 * smarter.settings.base, for pages on other domains.
 */
export function requestHeadersFactory(cookies: ChatCookies, context: ClientContext): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: applicationJson,
    "Content-Type": applicationJson,
    "X-CSRFToken": getCookie(cookies.csrfCookie, "") ?? "",
    "X-Smarter-Client": context.smarterClient,
    "X-Smarter-ClientVersion": context.smarterClientVersion,
    "X-Smarter-ClientType": "react",
    "X-Smarter-Capabilities": `${CHAT_CONTRACT_V2_CAPABILITY}, ${CONTENT_CHOICES_CAPABILITY}`,
  };
  if (context.smarterRequestId) {
    headers["X-Smarter-RequestId"] = context.smarterRequestId;
  }
  if (context.apiKey) {
    headers.Authorization = `Token ${context.apiKey}`;
  }
  if (context.visitorId) {
    headers[VISITOR_HEADER] = context.visitorId;
  }
  return headers;
}

/** Whether the platform refused the user's token, rather than, e.g., the LLM provider its api key, which is a 401 too. */
async function isUserTokenRefused(response: Response): Promise<boolean> {
  if (response.status !== 401) return false;
  try {
    const json = (await response.clone().json()) as { error?: { errorClass?: string } };
    return json.error?.errorClass === UNAUTHORIZED_ERROR_CLASS;
  } catch {
    return false;
  }
}

/**
 * Sends a request as the page's signed-in user, if there is one, and once more, with a new token, if the platform
 * refuses the first. Returns the response, and the user that it is for.
 *
 * With expectedUser, the user whose chat session it is (null for an anonymous one), nothing is sent for anybody else:
 * it throws a UserChangedError.
 */
async function fetchAsUser(
  url: string,
  init: RequestInit & { headers: Record<string, string> },
  context: ClientContext,
  expectedUser?: string | null,
): Promise<{ response: Response; user: string | null }> {
  const send = async (refresh: boolean) => {
    const token = await userToken(context.getUserToken, refresh);
    const user = tokenUser(token);
    if (expectedUser !== undefined && user !== expectedUser) throw new UserChangedError();
    const headers = token ? { ...init.headers, [USER_TOKEN_HEADER]: token } : init.headers;
    // the browser's fetch() is looked up for each request, because a page may replace it.
    const sendRequest = context.fetch ?? fetch;
    return { response: await sendRequest(url, { ...init, headers }), user };
  };
  const first = await send(false);
  if (!context.getUserToken || !(await isUserTokenRefused(first.response))) return first;
  return send(true);
}

function requestInitFactory(
  headers: Record<string, string>,
  body: unknown,
): RequestInit & { headers: Record<string, string> } {
  return {
    method: "POST",
    credentials: "include",
    mode: "cors",
    headers,
    body: JSON.stringify(body),
  };
}

/** The response's JSON, or a SmarterApiError when it isn't JSON. */
async function getJson(response: Response): Promise<Record<string, unknown>> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes(applicationJson)) {
    const text = await response.text();
    throw new SmarterApiError(
      interpolate(gettext("Unexpected response from the Smarter api (http %(status)s): %(text)s"), {
        status: response.status,
        text: text.slice(0, 200),
      }),
      response.status,
    );
  }
  return (await response.json()) as Record<string, unknown>;
}

/** The error message of an api error response, whatever its shape. */
export function errorMessage(json: Record<string, unknown>, response: ResponseStatus): string {
  const error = (json.error ?? (json.data as Record<string, unknown> | undefined)?.error) as unknown;
  if (typeof error === "string") {
    return error;
  }
  if (error && typeof error === "object") {
    const { message, description } = error as Record<string, unknown>;
    if (typeof message === "string") return message;
    if (typeof description === "string") return description;
  }
  return interpolate(gettext("The Smarter api returned http %(status)s %(statusText)s"), {
    status: response.status,
    statusText: response.statusText,
  }).trim();
}

/**
 * A configuration in version 2 of the contract: as is, or converted from version 1, whose keys are
 * renamed at every depth ("chatbot" for "llmclient", e.g. "url_chatbot" for "url_llmclient"). Null if
 * it has no LLMClient, or no prompt api url.
 */
export function normalizeConfig(data: unknown): ChatConfig | null {
  if (!data || typeof data !== "object") return null;
  const config = data as Record<string, unknown>;
  if (config.contract === CHAT_CONTRACT_V2) {
    const llmclient = config.llmclient as LLMClientConfig | undefined;
    return llmclient?.url_llmclient ? withLegacyChatbot(config as Contract.PromptChatApiConfig) : null;
  }
  const chatbot = config.chatbot as Record<string, unknown> | undefined;
  if (!chatbot || typeof chatbot.url_chatbot !== "string") return null;
  return withLegacyChatbot(fromLegacyKeyNames(config) as Contract.PromptChatApiConfig);
}

/**
 * A version 1 value with the key names of version 2, at every depth: the inverse of the backend's
 * renames (smarter.apps.backoffice.prompt.contract.models.LEGACY_KEY_RENAMES), "chatbot" to "llmclient" and
 * "accountNumber" to "account_number". ("chat_history" is the same in both versions.)
 */
function fromLegacyKeyNames(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(fromLegacyKeyNames);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key.replaceAll("chatbot", "llmclient").replaceAll("accountNumber", "account_number"),
      fromLegacyKeyNames(item),
    ]),
  );
}

/**
 * A copy of a version 2 configuration, with the deprecated "chatbot", a read-only alias of its
 * "llmclient", for code written for version 1. The alias is not enumerable, so it is never serialized,
 * e.g. by the Console, which displays the configuration as JSON.
 */
export function withLegacyChatbot(config: Contract.PromptChatApiConfig): ChatConfig {
  const copy = { ...config };
  Object.defineProperty(copy, "chatbot", {
    get(this: Contract.PromptChatApiConfig) {
      return this.llmclient;
    },
    enumerable: false,
  });
  return copy as ChatConfig;
}

/** The config api's query parameter that asks for the configuration's diagnostic parts. */
export const VERBOSE_PARAMETER = "verbose";

/**
 * The LLMClient's configuration. The caller saves its session key and debug mode in their cookies
 * (see saveConfigCookies), once it knows that it keeps this configuration: of two requests that
 * overlap, each starts a session, and the cookie must name the one that the chat continues.
 *
 * With verbose, the platform adds the configuration's diagnostic parts, which the Console displays:
 * the session's tool calls, the complete meta_data, and the lists of plugins and extensions. They are
 * costly to build, so the chat asks for them only while the Console displays them. A deployed
 * LLMClient's own host, and an older platform, ignore it.
 *
 * sessionKey is the session that the chat is in, which a refresh keeps. Without it, the cookie's session is resumed,
 * or else the signed-in user's latest one, unless newSession asks for a new one.
 *
 * Resolves to the configuration, and the user whose session it is.
 */
export async function fetchConfig(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  verbose = false,
  sessionKey: string | null = null,
  newSession = false,
): Promise<{ config: ChatConfig; user: string | null }> {
  sessionKey = sessionKey || getCookie(cookies.sessionCookie, "");
  const headers = requestHeadersFactory(cookies, context);
  const body = newSession ? { session_key: sessionKey, new_session: true } : { session_key: sessionKey };
  const init = requestInitFactory(headers, body);
  const url = new URL(urlFactory(apiUrl, "config/", sessionKey));
  if (verbose) {
    url.searchParams.append(VERBOSE_PARAMETER, "true");
  }
  const { response, user } = await fetchAsUser(url.toString(), init, context);
  const json = await getJson(response);
  if (!response.ok) {
    throw new SmarterApiError(errorMessage(json, response), response.status);
  }
  const config = normalizeConfig(json.data);
  if (!config) {
    throw new SmarterApiError(gettext("The Smarter api returned an incomplete configuration."), response.status);
  }
  return { config, user };
}

/**
 * Saves a configuration's session key and debug mode in their cookies, for the next page load. A session that the page
 * chose, which is the cookie's preset value, isn't saved: the page names it again.
 */
export function saveConfigCookies(cookies: ChatCookies, config: ChatConfig): void {
  if (!cookies.sessionCookie.value) setCookie(cookies.sessionCookie, config.session_key);
  setCookie(cookies.debugCookie, config.debug_mode);
}

/** The completion in a prompt response's body, which is a JSON string. */
function parseBody(json: Record<string, unknown>): Record<string, unknown> | null {
  const body = (json.data as Record<string, unknown> | undefined)?.body;
  if (typeof body === "string") {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
}

function smarterMessages(completion: Record<string, unknown> | null | undefined): ApiMessage[] {
  const smarter = completion?.smarter as { messages?: ApiMessage[] } | undefined;
  return Array.isArray(smarter?.messages) ? smarter.messages : [];
}

/**
 * Reads a Server-Sent Events stream, and calls onEvent with each event's name and data. Comments
 * (e.g. keepalives) and retry hints are ignored.
 */
export async function readEventStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: string, data: string) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const dispatch = (frame: string) => {
    let event = "message";
    const data: string[] = [];
    for (const line of frame.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
    }
    if (data.length > 0) onEvent(event, data.join("\n"));
  };

  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done }).replace(/\r\n?/g, "\n");
    let boundary = buffer.indexOf("\n\n");
    while (boundary >= 0) {
      dispatch(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf("\n\n");
    }
    if (done) break;
  }
  if (buffer.trim()) dispatch(buffer);
}

/**
 * The api's JSON, and its http status, from a prompt's event stream. Progress events are passed to
 * onProgress as they arrive.
 */
async function readPromptEventStream(
  response: Response,
  onProgress: (event: PromptProgressEvent) => void,
): Promise<{ json: Record<string, unknown>; status: number }> {
  // assigned in a callback, which typescript's narrowing doesn't see.
  const received: { result: { status?: number; response?: Record<string, unknown> } | null } = { result: null };
  if (!response.body) {
    throw new SmarterApiError(gettext("The Smarter api returned an empty event stream."), response.status);
  }
  await readEventStream(response.body, (event, data) => {
    try {
      if (event === "progress") onProgress(JSON.parse(data) as PromptProgressEvent);
      else if (event === "result") received.result = JSON.parse(data) as typeof received.result;
    } catch {
      // a malformed event. The result is required, below; progress is optional.
    }
  });
  if (!received.result) {
    throw new SmarterApiError(gettext("The Smarter api's event stream ended without a result."), response.status);
  }
  const { status, response: json } = received.result;
  return { json: json ?? {}, status: status ?? response.status };
}

interface CompletionUsage {
  completion_tokens?: number;
  completion_tokens_details?: { reasoning_tokens?: number };
}

/**
 * A "smarter" message that explains a completion that the LLM stopped because it reached the
 * LLMClient's max tokens, i.e. whose finish_reason is "length", or null. A reasoning model can
 * spend all of its tokens reasoning, and then return an empty response, which is otherwise
 * displayed as nothing at all.
 */
export function maxTokensMessage(completion: Record<string, unknown> | null | undefined): ApiMessage | null {
  const choices = completion?.choices as
    { finish_reason?: string; message?: { content?: string | null } }[] | undefined;
  const choice = Array.isArray(choices) ? choices[0] : undefined;
  if (choice?.finish_reason !== "length") return null;
  const usage = completion?.usage as CompletionUsage | undefined;
  const tokens = usage?.completion_tokens;
  const reasoning = usage?.completion_tokens_details?.reasoning_tokens;
  const incomplete = !!choice.message?.content;
  let explanation: string;
  if (tokens && reasoning) {
    explanation = incomplete
      ? ngettext(
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion token, %(reasoning)s of which it spent reasoning, so its response is incomplete.",
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion tokens, %(reasoning)s of which it spent reasoning, so its response is incomplete.",
          tokens,
        )
      : ngettext(
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion token, %(reasoning)s of which it spent reasoning, so its response is empty.",
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion tokens, %(reasoning)s of which it spent reasoning, so its response is empty.",
          tokens,
        );
  } else if (tokens) {
    explanation = incomplete
      ? ngettext(
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion token, so its response is incomplete.",
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion tokens, so its response is incomplete.",
          tokens,
        )
      : ngettext(
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion token, so its response is empty.",
          "The LLM reached this LLMClient's max tokens of %(tokens)s completion tokens, so its response is empty.",
          tokens,
        );
  } else {
    explanation = incomplete
      ? gettext("The LLM reached this LLMClient's max tokens, so its response is incomplete.")
      : gettext("The LLM reached this LLMClient's max tokens, so its response is empty.");
  }
  // Translators: defaultMaxTokens is a field of the LLMClient's manifest, which is not translated.
  const advice = gettext("Raise defaultMaxTokens in the LLMClient's manifest.");
  return {
    role: SenderRoleEnum.SMARTER,
    content: `${interpolate(explanation, { tokens, reasoning })} ${advice}`,
  };
}

/** A failed prompt's messages, with a "smarter_error" message to display, if they have none. */
function failedPrompt(messages: ApiMessage[], error: string): PromptResult {
  const hasErrorMessage = messages.some((message) => message.role === SenderRoleEnum.SMARTER_ERROR);
  return {
    messages: hasErrorMessage ? messages : [...messages, { role: SenderRoleEnum.SMARTER_ERROR, content: error }],
    error,
  };
}

/** Whether a value from the platform is a tool call that waits for the user: it has a toolCallId, a server and a tool. */
function isToolConfirmation(value: unknown): value is ToolConfirmation {
  if (!value || typeof value !== "object") return false;
  const confirmation = value as Record<string, unknown>;
  return (
    typeof confirmation.toolCallId === "string" &&
    typeof confirmation.server === "string" &&
    typeof confirmation.tool === "string"
  );
}

/** Whether a value is a provider request: an object with a list of messages. */
function isProviderRequest(value: unknown): value is ProviderRequest {
  if (typeof value !== "object" || value === null) return false;
  return Array.isArray((value as { messages?: unknown }).messages);
}

/** The result of a prompt, from a version 2 response. */
function promptResultV2(json: Record<string, unknown>, response: ResponseStatus): PromptResult {
  const data = json.data as {
    status?: number;
    messages?: ApiMessage[];
    completion?: Record<string, unknown> | null;
    confirmation?: ToolConfirmation | null;
    smarter_content_choice?: unknown;
    smarter_interview?: unknown;
    smarter_provider_request?: unknown;
  };
  const messages = Array.isArray(data.messages) ? data.messages : [];
  const ok = response.status >= 200 && response.status < 300 && !json.error;
  if (ok) {
    const truncated = maxTokensMessage(data.completion);
    const result: PromptResult = { messages: truncated ? [...messages, truncated] : messages, error: null };
    if (isToolConfirmation(data.confirmation)) {
      result.confirmation = data.confirmation;
    }
    if (isContentChoice(data.smarter_content_choice)) {
      result.contentChoice = data.smarter_content_choice;
    }
    if (isInterviewProgress(data.smarter_interview)) {
      result.interview = data.smarter_interview;
    }
    if (isProviderRequest(data.smarter_provider_request)) {
      result.providerRequest = data.smarter_provider_request;
    }
    return result;
  }
  return failedPrompt(messages, errorMessage(json, response));
}

/** The result of a prompt, from a version 1 response: a Lambda style response, whose body is a JSON string. */
function promptResultV1(json: Record<string, unknown>, response: ResponseStatus): PromptResult {
  const body = parseBody(json);
  const statusCode = (json.data as Record<string, unknown> | undefined)?.statusCode;
  const ok = response.status >= 200 && response.status < 300;

  if (ok && (statusCode === undefined || statusCode === 200) && body) {
    const truncated = maxTokensMessage(body);
    return { messages: truncated ? [...smarterMessages(body), truncated] : smarterMessages(body), error: null };
  }

  // a failed prompt: the provider's error, with the messages of the backend's response, if any.
  const bodyError = body?.error as { message?: string } | undefined;
  const error = bodyError?.message || errorMessage(json, response);
  return failedPrompt(smarterMessages(body?.response as Record<string, unknown> | undefined), error);
}

/** The result of a prompt, from the api's JSON and http status, in either version of the contract. */
function promptResult(json: Record<string, unknown>, response: ResponseStatus): PromptResult {
  const data = json.data as Record<string, unknown> | undefined;
  return data?.contract === CHAT_CONTRACT_V2 ? promptResultV2(json, response) : promptResultV1(json, response);
}

/**
 * Sends the person's new message to the LLMClient's prompt api: the platform keeps the session's thread, and uses only
 * the latest user message of the messages sent. Resolves to the messages to add to the thread.
 * A failed prompt resolves too, with its error, and with a "smarter_error" message to display.
 *
 * With onProgress, the prompt's progress is requested as Server-Sent Events, and each step is
 * passed to onProgress while the prompt runs.
 *
 * With a decision, the prompt answers the tool call that the session's last prompt paused for, and continues it. The
 * platform then ignores the messages.
 *
 * With an answer, the prompt's message answers the question that the session's last prompt ended with.
 *
 * attachments are the tokens of the files that the message is sent with, which uploadAttachment() uploaded.
 *
 * user is the user whose chat session it is, as fetchConfig() resolved it. If the page's user is another one by now, it
 * rejects with a UserChangedError, and sends nothing.
 */
export async function fetchPrompt(
  config: ChatConfig,
  messages: ApiMessage[],
  cookies: ChatCookies,
  context: ClientContext,
  onProgress?: (event: PromptProgressEvent) => void,
  decision?: ToolDecision,
  user: string | null = null,
  answer?: ContentChoiceAnswer,
  attachments: string[] = [],
): Promise<PromptResult> {
  // the configuration's session, which the platform chose, rather than the cookie's: the page can read another
  // LLMClient's session key from a cookie of a shorter path, which would start a new session on every prompt.
  const sessionKey = config.session_key || getCookie(cookies.sessionCookie, "");
  const headers = requestHeadersFactory(cookies, context);
  if (onProgress) {
    headers.Accept = `${textEventStream}, ${applicationJson}`;
  }
  const body: Contract.PromptChatApiPromptRequest = { session_key: sessionKey, messages };
  if (decision) body.confirmation = decision;
  if (answer) body.smarter_content_choice_answer = answer;
  if (attachments.length > 0) body.smarter_attachments = attachments;
  const init = requestInitFactory(headers, body);
  const url = urlFactory(config.llmclient.url_llmclient, null, sessionKey);
  const { response } = await fetchAsUser(url, init, context, user);

  const contentType = response.headers.get("content-type") ?? "";
  if (onProgress && contentType.includes(textEventStream)) {
    const { json, status } = await readPromptEventStream(response, onProgress);
    return promptResult(json, { status, statusText: "" });
  }
  return promptResult(await getJson(response), response);
}

/**
 * Saves a person's pick of one of the two answers of a side-by-side pair, both, or neither, which is final. The pair
 * is an A/B test's: see ContentChoice's side_by_side. Returns the pair, with the pick.
 *
 * user is the user whose chat session it is, as fetchPrompt()'s is: nobody else's pick is sent.
 */
export async function sendPick(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  answer: ContentChoiceAnswer,
  user: string | null = null,
): Promise<ContentChoice> {
  const sessionKey = config.session_key;
  const headers = requestHeadersFactory(cookies, context);
  const body: Contract.PromptChatApiPickRequest = { session_key: sessionKey, smarter_content_choice_answer: answer };
  const init = requestInitFactory(headers, body);
  const { response } = await fetchAsUser(urlFactory(apiUrl, "feedback/", sessionKey), init, context, user);
  const json = await getJson(response);
  if (!response.ok) {
    throw new SmarterApiError(errorMessage(json, response), response.status);
  }
  const data = json.data as { smarter_content_choice?: unknown } | undefined;
  if (!isContentChoice(data?.smarter_content_choice)) {
    throw new SmarterApiError(gettext("The Smarter api returned an incomplete answer."), response.status);
  }
  return data.smarter_content_choice;
}

/**
 * Saves a person's vote on one of the LLM's messages, which replaces their last one. A null vote withdraws it.
 *
 * user is the user whose chat session it is, as fetchPrompt()'s is: nobody else's vote is sent.
 */
export async function sendFeedback(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  messageId: string,
  vote: FeedbackVote | null,
  user: string | null = null,
): Promise<void> {
  const sessionKey = config.session_key;
  const headers = requestHeadersFactory(cookies, context);
  const feedback: Contract.PromptChatApiFeedback = { smarter_message_id: messageId, vote };
  const body: Contract.PromptChatApiFeedbackRequest = { session_key: sessionKey, smarter_feedback: feedback };
  const init = requestInitFactory(headers, body);
  const { response } = await fetchAsUser(urlFactory(apiUrl, "feedback/", sessionKey), init, context, user);
  const json = await getJson(response);
  if (!response.ok) {
    throw new SmarterApiError(errorMessage(json, response), response.status);
  }
}

/**
 * Asks the LLMClient to forget the visitor whom context.visitorId names: to delete their profile at once. Returns
 * whether there was a profile to delete. The caller replaces the id, so that the next request starts no profile from it.
 *
 * user is the user whose chat session it is, as fetchPrompt()'s is.
 */
export async function sendForgetMe(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  user: string | null = null,
): Promise<boolean> {
  const sessionKey = config.session_key;
  const headers = requestHeadersFactory(cookies, context);
  const body: Contract.PromptChatApiForgetRequest = { session_key: sessionKey, smarter_forget_me: true };
  const init = requestInitFactory(headers, body);
  const { response } = await fetchAsUser(urlFactory(apiUrl, "feedback/", sessionKey), init, context, user);
  const json = await getJson(response);
  if (!response.ok) {
    throw new SmarterApiError(errorMessage(json, response), response.status);
  }
  const data = json.data as Partial<Contract.PromptChatApiSmarterForgotten> | undefined;
  return data?.smarter_forgotten === true;
}

/**
 * Turns a recording of what the person said into text, which the chat puts in the message box for them to read,
 * change and send. data is the recording, base64-encoded.
 *
 * user is the user whose chat session it is, as fetchPrompt()'s is.
 */
export async function sendRecording(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  recording: Contract.PromptChatApiRecording,
  user: string | null = null,
): Promise<string> {
  const sessionKey = config.session_key;
  const headers = requestHeadersFactory(cookies, context);
  const body: Contract.PromptChatApiTranscriptionRequest = {
    session_key: sessionKey,
    smarter_transcription: recording,
  };
  const init = requestInitFactory(headers, body);
  const { response } = await fetchAsUser(urlFactory(apiUrl, "transcription/", sessionKey), init, context, user);
  const json = await getJson(response);
  if (!response.ok) {
    throw new SmarterApiError(errorMessage(json, response), response.status);
  }
  const data = json.data as Partial<Contract.PromptChatApiSmarterTranscript> | undefined;
  const text = data?.smarter_transcription?.text;
  if (typeof text !== "string") {
    throw new SmarterApiError(gettext("The Smarter api returned an incomplete answer."), response.status);
  }
  return text;
}

/** The files of the attachment api's response. */
async function attachmentsFrom(response: Response): Promise<Attachment[]> {
  const json = await getJson(response);
  if (!response.ok) {
    throw new SmarterApiError(errorMessage(json, response), response.status);
  }
  const data = json.data as Partial<Contract.PromptChatApiSmarterAttachments> | undefined;
  return data?.smarter_attachments ?? [];
}

/**
 * Uploads a file, which a worker of the platform's prepares for the LLM. Resolves to the file, which is being processed.
 *
 * user is the user whose chat session it is, as fetchPrompt()'s is.
 */
export async function uploadAttachment(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  file: File,
  user: string | null = null,
): Promise<Attachment> {
  const headers = requestHeadersFactory(cookies, context);
  // the browser sets a form's Content-Type itself, with the boundary between its fields.
  delete headers["Content-Type"];
  const body = new FormData();
  body.append("file", file, file.name);
  const init = { ...requestInitFactory(headers, {}), body };
  const { response } = await fetchAsUser(urlFactory(apiUrl, "attachments/", config.session_key), init, context, user);
  const [attachment] = await attachmentsFrom(response);
  if (!attachment) {
    throw new SmarterApiError(gettext("The Smarter api returned an incomplete answer."), response.status);
  }
  return attachment;
}

/** Sends a question about uploaded files to the attachment api. */
async function askAttachments(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  question: Omit<Contract.PromptChatApiAttachmentRequest, "session_key">,
  user: string | null,
): Promise<Attachment[]> {
  const body: Contract.PromptChatApiAttachmentRequest = { session_key: config.session_key, ...question };
  const init = requestInitFactory(requestHeadersFactory(cookies, context), body);
  const { response } = await fetchAsUser(urlFactory(apiUrl, "attachments/", config.session_key), init, context, user);
  return attachmentsFrom(response);
}

/** Asks whether uploaded files are ready. */
export async function fetchAttachments(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  tokens: string[],
  user: string | null = null,
): Promise<Attachment[]> {
  return askAttachments(apiUrl, cookies, context, config, { smarter_attachments: tokens }, user);
}

/** Deletes an uploaded file that the person took out of their message. */
export async function removeAttachment(
  apiUrl: string,
  cookies: ChatCookies,
  context: ClientContext,
  config: ChatConfig,
  token: string,
  user: string | null = null,
): Promise<void> {
  await askAttachments(apiUrl, cookies, context, config, { smarter_remove_attachment: token }, user);
}
