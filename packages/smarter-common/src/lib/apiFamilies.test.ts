import { describe, expect, it } from "vitest";

import {
  familyOfPath,
  trimSlashes,
  geminiSchema,
  isGeminiUrl,
  isOpenAIUrl,
  nativeRequest,
  requestPaths,
  requestTarget,
  type ApiFamilyProxy,
  type RequestTarget,
  type TemplateBody,
} from "./apiFamilies";

/** A Proxy of a provider, with its default model and its api. */
function makeProxy(name: string, overrides: Partial<ApiFamilyProxy> = {}): ApiFamilyProxy {
  return {
    providerDefaultModel: `${name}-model`,
    upstreamUrl: `https://api.${name}.example.com/v1/`,
    allowedPaths: ["chat/completions", "models", "models/*"],
    ...overrides,
  };
}

const body: TemplateBody = {
  max_tokens: 256,
  messages: [
    { role: "system", content: "Be brief." },
    { role: "assistant", content: "Hi!" },
    { role: "user", content: "Weather?" },
    { role: "assistant", content: "Where?" },
    { role: "user", content: "Paris" },
  ],
  tools: [
    {
      type: "function",
      function: { name: "getWeather", description: "The weather.", parameters: { type: "object", properties: {} } },
    },
  ],
};

/** A target of another provider's OpenAI-compatible api, with a model that takes tools at any reasoning effort. */
function target(model: string, overrides: Partial<RequestTarget> = {}): RequestTarget {
  return { model, upstreamUrl: "https://api.example.com/v1/", toolsReasoningEffort: null, ...overrides };
}

const OPENAI_URL = "https://api.openai.com/v1/";

describe("familyOfPath", () => {
  it.each([
    ["chat/completions", "openai"],
    ["/v1/chat/completions/", "openai"],
    ["compat/v1/chat/completions", "openai"],
    ["v1/messages", "anthropic"],
    ["v2/chat", "cohere"],
    ["v1beta/models/gemini-2.5-flash:generateContent", "gemini"],
    ["models", null],
    ["v1/messages/count_tokens", null],
    ["v1/chat", null],
    ["", null],
  ])("%s is %s", (path, family) => {
    expect(familyOfPath(path)).toBe(family);
  });
});

describe("trimSlashes", () => {
  it("strips leading and trailing slashes, or only trailing ones", () => {
    expect(trimSlashes("//v1/messages//")).toBe("v1/messages");
    expect(trimSlashes("https://example.com/v1//", false)).toBe("https://example.com/v1");
    expect(trimSlashes("///")).toBe("");
    expect(trimSlashes("")).toBe("");
  });

  it("is fast on a long run of slashes", () => {
    const text = "/".repeat(100_000) + "x";
    const started = performance.now();
    expect(trimSlashes(text)).toBe("x");
    expect(performance.now() - started).toBeLessThan(100);
  });
});

describe("requestPaths", () => {
  it("offers the paths that aren't patterns, those of a family first", () => {
    const proxy = makeProxy("openai", { allowedPaths: ["models", "models/*", "chat/completions", "embeddings"] });
    expect(requestPaths(proxy)).toEqual(["chat/completions", "models", "embeddings"]);
  });

  it("offers Gemini's generateContent for its default model", () => {
    const proxy = makeProxy("googleai", {
      providerDefaultModel: "gemini-2.5-flash",
      upstreamUrl: "https://generativelanguage.googleapis.com/",
      allowedPaths: ["v1beta/models", "v1beta/models/*"],
    });
    expect(requestPaths(proxy)).toEqual(["v1beta/models/gemini-2.5-flash:generateContent", "v1beta/models"]);
  });

  it("offers no generateContent for another provider's models/*, or without a default model", () => {
    const anthropic = makeProxy("anthropic", { allowedPaths: ["v1/models/*"] });
    expect(requestPaths(anthropic)).toEqual([]);
    const gemini = makeProxy("googleai", {
      providerDefaultModel: null,
      upstreamUrl: "https://generativelanguage.googleapis.com/",
      allowedPaths: ["v1beta/models/*"],
    });
    expect(requestPaths(gemini)).toEqual([]);
  });

  it("offers no generateContent for an upstream that only mentions Gemini's host", () => {
    const proxy = makeProxy("googleai", {
      providerDefaultModel: "gemini-2.5-flash",
      upstreamUrl: "https://generativelanguage.googleapis.com.example.org/",
      allowedPaths: ["v1beta/models/*"],
    });
    expect(requestPaths(proxy)).toEqual([]);
  });
});

describe("isGeminiUrl", () => {
  it("is true for Gemini's host only", () => {
    expect(isGeminiUrl("https://generativelanguage.googleapis.com/v1beta")).toBe(true);
    expect(isGeminiUrl("https://generativelanguage.googleapis.com.example.org/")).toBe(false);
    expect(isGeminiUrl("https://example.org/?generativelanguage.googleapis.com")).toBe(false);
  });

  it("is false for a url that doesn't parse", () => {
    expect(isGeminiUrl("not a url")).toBe(false);
  });
});

describe("isOpenAIUrl", () => {
  it("is true for OpenAI's host only", () => {
    expect(isOpenAIUrl(OPENAI_URL)).toBe(true);
    expect(isOpenAIUrl("https://api.openai.com.example.org/v1/")).toBe(false);
    expect(isOpenAIUrl("https://example.org/?api.openai.com")).toBe(false);
    expect(isOpenAIUrl("not a url")).toBe(false);
  });
});

describe("requestTarget", () => {
  it("is a Proxy's default model, upstream and reasoning effort for tools", () => {
    const proxy = makeProxy("openai", {
      providerDefaultModel: "gpt-6-luna",
      upstreamUrl: OPENAI_URL,
      providerDefaultModelToolsReasoningEffort: "none",
    });
    expect(requestTarget(proxy)).toEqual({
      model: "gpt-6-luna",
      upstreamUrl: OPENAI_URL,
      toolsReasoningEffort: "none",
    });
  });

  it("is empty without a Proxy, and sends no reasoning effort when the Proxy doesn't say", () => {
    expect(requestTarget(null)).toEqual({ model: "", upstreamUrl: "", toolsReasoningEffort: null });
    const proxy = makeProxy("openai", { providerDefaultModel: null });
    expect(requestTarget(proxy)).toEqual({ model: "", upstreamUrl: proxy.upstreamUrl, toolsReasoningEffort: null });
  });
});

describe("geminiSchema", () => {
  it("drops additionalProperties at any depth, and keeps the rest", () => {
    const schema = {
      type: "object",
      additionalProperties: false,
      properties: {
        filter: { type: "object", additionalProperties: false, properties: { tag: { type: "string" } } },
        tags: { type: "array", items: [{ type: "object", additionalProperties: true }] },
      },
      required: ["filter"],
    };
    expect(geminiSchema(schema)).toEqual({
      type: "object",
      properties: {
        filter: { type: "object", properties: { tag: { type: "string" } } },
        tags: { type: "array", items: [{ type: "object" }] },
      },
      required: ["filter"],
    });
  });
});

describe("nativeRequest", () => {
  it("adds the model to another provider's OpenAI chat completion, and a Cohere v2 chat", () => {
    expect(nativeRequest("openai", body, target("llama"))).toEqual({ model: "llama", ...body });
    expect(nativeRequest("cohere", body, target("command-a"))).toEqual({ model: "command-a", ...body });
  });

  it("sends OpenAI's own api max_completion_tokens, which its reasoning models require", () => {
    const request = nativeRequest("openai", body, target("gpt-4o-mini", { upstreamUrl: OPENAI_URL }));
    expect(request.max_tokens).toBeUndefined();
    expect(request.max_completion_tokens).toBe(256);
    expect(request.reasoning_effort).toBeUndefined();
  });

  it("sends the target's reasoning effort with tools only", () => {
    const luna = target("gpt-6-luna", { upstreamUrl: OPENAI_URL, toolsReasoningEffort: "none" });
    expect(nativeRequest("openai", body, luna).reasoning_effort).toBe("none");
    const withoutTools = nativeRequest("openai", { messages: [{ role: "user", content: "Hi" }] }, luna);
    expect(withoutTools).toEqual({ model: "gpt-6-luna", messages: [{ role: "user", content: "Hi" }] });
  });

  it("writes an Anthropic message, with its system prompt apart, starting with the user", () => {
    expect(nativeRequest("anthropic", body, target("claude"))).toEqual({
      model: "claude",
      max_tokens: 256,
      system: "Be brief.",
      messages: [
        { role: "user", content: "Weather?" },
        { role: "assistant", content: "Where?" },
        { role: "user", content: "Paris" },
      ],
      tools: [{ name: "getWeather", description: "The weather.", input_schema: { type: "object", properties: {} } }],
    });
  });

  it("gives an Anthropic message the default max_tokens, and no system or tools without them", () => {
    const request = nativeRequest("anthropic", { messages: [{ role: "user", content: "Hi" }] }, target("claude"));
    expect(request).toEqual({ model: "claude", max_tokens: 1024, messages: [{ role: "user", content: "Hi" }] });
  });

  it("writes a Gemini generateContent request, without the model, which is in its path", () => {
    expect(nativeRequest("gemini", body, target("gemini"))).toEqual({
      systemInstruction: { parts: [{ text: "Be brief." }] },
      contents: [
        { role: "user", parts: [{ text: "Weather?" }] },
        { role: "model", parts: [{ text: "Where?" }] },
        { role: "user", parts: [{ text: "Paris" }] },
      ],
      tools: [
        {
          functionDeclarations: [
            { name: "getWeather", description: "The weather.", parameters: { type: "object", properties: {} } },
          ],
        },
      ],
      generationConfig: { maxOutputTokens: 256 },
    });
  });

  it("writes a Gemini request without a system prompt, tools or max_tokens", () => {
    const request = nativeRequest("gemini", { messages: [{ role: "user", content: "Hi" }] }, target("gemini"));
    expect(request).toEqual({ contents: [{ role: "user", parts: [{ text: "Hi" }] }] });
  });
});
