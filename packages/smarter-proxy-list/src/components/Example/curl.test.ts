import { describe, expect, it } from "vitest";

import { makeObject } from "@/mocks/fixtures";

import { curlCommand, examplePaths, exampleUrl } from "@/components/Example/curl";

const BASE = "http://localhost:9357/api/v1/proxy/example-1";

describe("examplePaths", () => {
  it("is the Proxy's paths, an api family's first", () => {
    const proxy = makeObject(1, { allowedPaths: ["models", "chat/completions", "models/*"] });
    expect(examplePaths(proxy)).toEqual(["chat/completions", "models"]);
  });

  it("is the usual path of the api, for a Proxy that allows every path", () => {
    expect(examplePaths(makeObject(1, { allowedPaths: [] }))).toEqual(["chat/completions"]);
    const anthropic = makeObject(1, { allowedPaths: [], authHeader: "x-api-key" });
    expect(examplePaths(anthropic)).toEqual(["v1/messages"]);
  });

  it("is none, for a Proxy that allows only patterns", () => {
    expect(examplePaths(makeObject(1, { allowedPaths: ["models/*"] }))).toEqual([]);
  });
});

describe("exampleUrl", () => {
  it("joins the Proxy's url and the path", () => {
    expect(exampleUrl(makeObject(1), "/chat/completions")).toBe(`${BASE}/chat/completions`);
  });

  it("is on the custom domain, once one is verified", () => {
    const proxy = makeObject(1, { customUrl: "https://openai.llm.example.com/" });
    expect(exampleUrl(proxy, "v1/models")).toBe("https://openai.llm.example.com/v1/models");
  });
});

describe("curlCommand", () => {
  it("POSTs the native request of a family's path, for the default model", () => {
    const command = curlCommand(makeObject(1), "chat/completions");
    const lines = command.split(" \\\n");
    expect(lines[0]).toBe(`curl '${BASE}/chat/completions'`);
    expect(lines[1]).toBe('  -H "Authorization: Bearer $SMARTER_API_KEY"');
    expect(lines[2]).toBe('  -H "Content-Type: application/json"');
    const body = JSON.parse(lines[3].replace(/^ {2}-d '/, "").replace(/'$/, ""));
    // OpenAI's own api takes max_completion_tokens.
    expect(body).toEqual({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: "Hello! In one sentence, what can you do?" }],
      max_completion_tokens: 256,
    });
  });

  it("writes Anthropic's Messages request", () => {
    const proxy = makeObject(1, {
      upstreamUrl: "https://api.anthropic.com/",
      providerDefaultModel: "claude-haiku-5-5",
    });
    const command = curlCommand(proxy, "v1/messages");
    expect(command).toContain('"model": "claude-haiku-5-5"');
    expect(command).toContain('"max_tokens": 256');
  });

  it("GETs a path of no family", () => {
    const command = curlCommand(makeObject(1), "models");
    expect(command).toBe(`curl '${BASE}/models' \\\n  -H "Authorization: Bearer $SMARTER_API_KEY"`);
  });

  it("quotes a single quote for the shell", () => {
    const proxy = makeObject(1, { providerDefaultModel: "it's" });
    expect(curlCommand(proxy, "chat/completions")).toContain(`"model": "it'\\''s"`);
  });
});
