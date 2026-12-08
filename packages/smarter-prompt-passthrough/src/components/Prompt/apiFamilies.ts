/******************************************************************************
 * The API families whose native requests the Prompt Passthrough writes: the
 * request body that each provider's own api expects, for the same template.
 *
 * - openai: OpenAI's chat completions, which most providers also offer
 *   (chat/completions, v1/chat/completions, ...).
 * - anthropic: Anthropic's Messages api (v1/messages).
 * - cohere: Cohere's v2 Chat api (v2/chat).
 * - gemini: Google Gemini's generateContent (v1beta/models/<model>:generateContent),
 *   whose model is in the path, not the body.
 *
 * A path of no family, such as models, has no example body: the page sends it
 * as a GET.
 *****************************************************************************/
import type { Proxy } from "../Proxies";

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

/**
 * The family of a path, from its end, or null for a path of no family.
 *
 * :param path: A path of a Proxy, e.g. ``v1/messages``.
 * :returns: The path's family.
 */
export function familyOfPath(path: string): ApiFamily | null {
  const trimmed = path.trim().replace(/^\/+/, "").replace(/\/+$/, "");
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
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return false;
  }
  return hostname === GEMINI_HOST;
}

/**
 * The paths that the page offers for a Proxy: its allowed paths that aren't patterns, and, for Gemini's
 * ``v1beta/models/*``, its default model's generateContent. The paths of a family come first. A Proxy that
 * allows every path offers none, and the user types one.
 *
 * :param proxy: The Proxy.
 * :returns: The paths, without duplicates.
 */
export function requestPaths(proxy: Proxy): string[] {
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
      parameters: tool.function.parameters ?? { type: "object", properties: {} },
    }));
    request.tools = [{ functionDeclarations }];
  }
  if (body.max_tokens) {
    request.generationConfig = { maxOutputTokens: body.max_tokens };
  }
  return request;
}

/**
 * A template's request, in a family's native shape.
 *
 * :param family: The api family.
 * :param body: The template's body, an OpenAI chat completion without its model.
 * :param model: The model, which Gemini takes in its path instead.
 * :returns: The request body.
 */
export function nativeRequest(family: ApiFamily, body: TemplateBody, model: string): JsonObject {
  if (family === "anthropic") {
    return anthropicRequest(body, model);
  }
  if (family === "gemini") {
    return geminiRequest(body);
  }
  // OpenAI's chat completions, and Cohere's v2 Chat, which takes the same messages, tools and max_tokens.
  return { model, ...body };
}
