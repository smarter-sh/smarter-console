import { describe, expect, it } from "vitest";

import { makeProxy } from "@/mocks/fixtures";

import { familyOfPath, isGeminiUrl, nativeRequest, requestPaths, type TemplateBody } from "./apiFamilies";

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

describe("nativeRequest", () => {
  it("adds the model to an OpenAI chat completion, and a Cohere v2 chat", () => {
    expect(nativeRequest("openai", body, "gpt")).toEqual({ model: "gpt", ...body });
    expect(nativeRequest("cohere", body, "command-a")).toEqual({ model: "command-a", ...body });
  });

  it("writes an Anthropic message, with its system prompt apart, starting with the user", () => {
    expect(nativeRequest("anthropic", body, "claude")).toEqual({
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
    const request = nativeRequest("anthropic", { messages: [{ role: "user", content: "Hi" }] }, "claude");
    expect(request).toEqual({ model: "claude", max_tokens: 1024, messages: [{ role: "user", content: "Hi" }] });
  });

  it("writes a Gemini generateContent request, without the model, which is in its path", () => {
    expect(nativeRequest("gemini", body, "gemini")).toEqual({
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
    const request = nativeRequest("gemini", { messages: [{ role: "user", content: "Hi" }] }, "gemini");
    expect(request).toEqual({ contents: [{ role: "user", parts: [{ text: "Hi" }] }] });
  });
});
