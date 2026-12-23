/******************************************************************************
 * The API families whose native requests the console writes for a Proxy, e.g.
 * the Prompt Passthrough's templates and the Proxy list's curl example: the
 * request body that each provider's own api expects, for the same template.
 *
 * - openai: OpenAI's chat completions, which most providers also offer
 *   (chat/completions, v1/chat/completions, ...).
 * - anthropic: Anthropic's Messages api (v1/messages).
 * - cohere: Cohere's v2 Chat api (v2/chat).
 * - gemini: Google Gemini's generateContent (v1beta/models/<model>:generateContent),
 *   whose model is in the path, not the body.
 *
 * A path of no family, such as models, has no example body: it is sent as a GET.
 *****************************************************************************/
/**
 * What the api families need of a Proxy: the fields that every console package's Proxy type has, as
 * smarter.apps.backoffice.proxy.serializers.ProxySerializer serializes them.
 */
export interface ApiFamilyProxy {
  /** Glob patterns of the paths that callers may use. */
  allowedPaths: string[];
  /** The provider's api, to which the Proxy forwards. */
  upstreamUrl: string;
  /** The Proxy's Provider's default model, or null. */
  providerDefaultModel?: string | null;
  /** The reasoning_effort that a chat completion with tools must send to the default model, or null. */
  providerDefaultModelToolsReasoningEffort?: string | null;
}

export type ApiFamily = "openai" | "anthropic" | "cohere" | "gemini";

type JsonObject = Record<string, unknown>;

/** A message of a template, in OpenAI's shape. */
interface TemplateMessage {
  role: string;
  content: string;
}

/** A tool of a template, in OpenAI's shape. */
interface TemplateTool {
  type: string;
  function: { name: string; description?: string; parameters?: JsonObject };
}

/** A template's body: an OpenAI chat completion, without its model. */
export interface TemplateBody {
  messages?: TemplateMessage[];
  tools?: TemplateTool[];
  max_tokens?: number;
  [key: string]: unknown;
}

/** The max_tokens of a request whose template has none, for the apis that require one. */
export const DEFAULT_MAX_TOKENS = 1024;

/** Where a template's request goes: the model, and what the request must say to suit it. */
export interface RequestTarget {
  /** The model, e.g. the Proxy's Provider's default model. */
  model: string;
  /** The provider's api, to which the Proxy forwards, e.g. https://api.openai.com/v1/. */
  upstreamUrl: string;
  /** The reasoning_effort that a chat completion with tools must send to the model, or null to send none. */
  toolsReasoningEffort: string | null;
}

/**
 * The target of a Proxy's requests: its Provider's default model.
 *
 * :param proxy: The Proxy, or null.
 * :returns: The target; without a Proxy, no model and no upstream.
 */
export function requestTarget(proxy: ApiFamilyProxy | null): RequestTarget {
  return {
    model: proxy?.providerDefaultModel ?? "",
    upstreamUrl: proxy?.upstreamUrl ?? "",
    toolsReasoningEffort: proxy?.providerDefaultModelToolsReasoningEffort ?? null,
  };
}

/**
 * Text without its leading and trailing slashes, e.g. ``v1/messages`` for ``/v1/messages/``.
 *
 * A loop rather than a regular expression: ``/\/+$/`` takes quadratic time on a long run of slashes followed by
 * another character (CodeQL's js/polynomial-redos), and a path comes from a Proxy's configuration.
 *
 * :param text: The text.
 * :param leading: Whether to strip the leading slashes too.
 * :returns: The text, stripped.
 */
export function trimSlashes(text: string, leading = true): string {
  let start = 0;
  let end = text.length;
  if (leading) {
    while (start < end && text[start] === "/") {
      start += 1;
    }
  }
  while (end > start && text[end - 1] === "/") {
    end -= 1;
  }
  return text.slice(start, end);
}

/**
 * The family of a path, from its end, or null for a path of no family.
 *
 * :param path: A path of a Proxy, e.g. ``v1/messages``.
 * :returns: The path's family.
 */
export function familyOfPath(path: string): ApiFamily | null {
  const trimmed = trimSlashes(path.trim());
  if (/(^|\/)chat\/completions$/.test(trimmed)) {
    return "openai";
  }
  if (/(^|\/)v1\/messages$/.test(trimmed)) {
    return "anthropic";
  }
  if (/(^|\/)v2\/chat$/.test(trimmed)) {
    return "cohere";
  }
  if (/:generateContent$/.test(trimmed)) {
    return "gemini";
  }
  return null;
}

/** Gemini's models, whose generateContent the page offers, under a version, e.g. v1beta/models/*. */
const GEMINI_MODELS = /^(v1beta|v1)\/models\/\*$/;

/** The host of Gemini's api. */
const GEMINI_HOST = "generativelanguage.googleapis.com";

/**
 * Whether a url is on Gemini's api host.
 *
 * :param url: The url, e.g. a Proxy's upstream url.
 * :returns: Whether its host is Gemini's; false for a url that doesn't parse.
 */
export function isGeminiUrl(url: string): boolean {
  return hostOf(url) === GEMINI_HOST;
}

/** The host of OpenAI's api. */
const OPENAI_HOST = "api.openai.com";

/**
 * Whether a url is on OpenAI's api host.
 *
 * :param url: The url, e.g. a Proxy's upstream url.
 * :returns: Whether its host is OpenAI's; false for a url that doesn't parse.
 */
export function isOpenAIUrl(url: string): boolean {
  return hostOf(url) === OPENAI_HOST;
}

/**
 * The host of a url.
 *
 * :param url: The url, e.g. a Proxy's upstream url.
 * :returns: Its host name, or "" for a url that doesn't parse.
 */
function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/**
 * The paths that the console offers for a Proxy: its allowed paths that aren't patterns, and, for Gemini's
 * ``v1beta/models/*``, its default model's generateContent. The paths of a family come first. A Proxy that
 * allows every path offers none.
 *
 * :param proxy: The Proxy.
 * :returns: The paths, without duplicates.
 */
export function requestPaths(proxy: ApiFamilyProxy): string[] {
  const familyPaths: string[] = [];
  const otherPaths: string[] = [];
  for (const allowedPath of proxy.allowedPaths) {
    let path = allowedPath;
    if (path.includes("*")) {
      const isGemini = GEMINI_MODELS.test(path) && isGeminiUrl(proxy.upstreamUrl);
      if (!isGemini || !proxy.providerDefaultModel) {
        continue;
      }
      path = path.replaceAll("*", `${proxy.providerDefaultModel}:generateContent`);
    }
    if (familyOfPath(path)) {
      familyPaths.push(path);
    } else {
      otherPaths.push(path);
    }
  }
  return [...new Set([...familyPaths, ...otherPaths])];
}

/** The template's messages, with the system messages apart, and the conversation starting with the user. */
function splitMessages(body: TemplateBody) {
  const systemTexts: string[] = [];
  const conversation: TemplateMessage[] = [];
  for (const message of body.messages ?? []) {
    if (message.role === "system") {
      systemTexts.push(message.content);
      continue;
    }
    // Anthropic and Gemini start a conversation with the user.
    if (conversation.length === 0 && message.role !== "user") {
      continue;
    }
    conversation.push(message);
  }
  return { system: systemTexts.join("\n\n"), conversation };
}

function anthropicRequest(body: TemplateBody, model: string): JsonObject {
  const { system, conversation } = splitMessages(body);
  const request: JsonObject = {
    model,
    max_tokens: body.max_tokens ?? DEFAULT_MAX_TOKENS,
  };
  if (system) {
    request.system = system;
  }
  request.messages = conversation.map((message) => ({ role: message.role, content: message.content }));
  if (body.tools?.length) {
    request.tools = body.tools.map((tool) => ({
      name: tool.function.name,
      description: tool.function.description ?? "",
      input_schema: tool.function.parameters ?? { type: "object", properties: {} },
    }));
  }
  return request;
}

/** The JSON Schema keywords that Gemini's function declarations reject: their parameters are an OpenAPI subset. */
const GEMINI_UNSUPPORTED_SCHEMA_KEYS = new Set(["additionalProperties"]);

/**
 * A tool's JSON Schema, as Gemini's function declarations accept it: without the keywords that they reject.
 *
 * :param schema: A JSON Schema, or a part of one.
 * :returns: A copy, without those keywords at any depth.
 */
export function geminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) {
    return schema.map(geminiSchema);
  }
  if (!schema || typeof schema !== "object") {
    return schema;
  }
  const copy: JsonObject = {};
  for (const [key, value] of Object.entries(schema)) {
    if (GEMINI_UNSUPPORTED_SCHEMA_KEYS.has(key)) {
      continue;
    }
    copy[key] = geminiSchema(value);
  }
  return copy;
}

function geminiRequest(body: TemplateBody): JsonObject {
  const { system, conversation } = splitMessages(body);
  const request: JsonObject = {};
  if (system) {
    request.systemInstruction = { parts: [{ text: system }] };
  }
  request.contents = conversation.map((message) => {
    const role = message.role === "assistant" ? "model" : "user";
    return { role, parts: [{ text: message.content }] };
  });
  if (body.tools?.length) {
    const functionDeclarations = body.tools.map((tool) => ({
      name: tool.function.name,
      description: tool.function.description ?? "",
      parameters: geminiSchema(tool.function.parameters ?? { type: "object", properties: {} }),
    }));
    request.tools = [{ functionDeclarations }];
  }
  if (body.max_tokens) {
    request.generationConfig = { maxOutputTokens: body.max_tokens };
  }
  return request;
}

/**
 * An OpenAI chat completion, as the target accepts it.
 *
 * OpenAI's own api takes max_completion_tokens: its reasoning models reject the legacy max_tokens, and
 * every model accepts the new name. Other providers' OpenAI-compatible apis keep max_tokens, which not
 * all of them know by the new name. Some of OpenAI's reasoning models accept function tools only with
 * the target's toolsReasoningEffort, which older models reject, so it is sent only with tools.
 */
function openaiRequest(body: TemplateBody, target: RequestTarget): JsonObject {
  const request: JsonObject = { model: target.model, ...body };
  const renameMaxTokens = isOpenAIUrl(target.upstreamUrl) && request.max_tokens !== undefined;
  if (renameMaxTokens) {
    request.max_completion_tokens = request.max_tokens;
    delete request.max_tokens;
  }
  const hasTools = Boolean(body.tools?.length);
  if (hasTools && target.toolsReasoningEffort) {
    request.reasoning_effort = target.toolsReasoningEffort;
  }
  return request;
}

/**
 * A template's request, in a family's native shape.
 *
 * :param family: The api family.
 * :param body: The template's body, an OpenAI chat completion without its model.
 * :param target: Where the request goes: its model, which Gemini takes in its path instead, and its upstream.
 * :returns: The request body.
 */
export function nativeRequest(family: ApiFamily, body: TemplateBody, target: RequestTarget): JsonObject {
  if (family === "anthropic") {
    return anthropicRequest(body, target.model);
  }
  if (family === "gemini") {
    return geminiRequest(body);
  }
  if (family === "cohere") {
    // Cohere's v2 Chat takes the same messages, tools and max_tokens.
    return { model: target.model, ...body };
  }
  return openaiRequest(body, target);
}
