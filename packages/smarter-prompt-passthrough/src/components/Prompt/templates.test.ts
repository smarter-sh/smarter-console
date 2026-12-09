import { describe, expect, it } from "vitest";

import type { RequestTarget } from "@smarter/common";
import getPromptTemplate, { promptTemplates } from "./templates";

function target(model: string): RequestTarget {
  return { model, upstreamUrl: "https://api.example.com/v1/", toolsReasoningEffort: null };
}

describe("getPromptTemplate", () => {
  it("writes the template as an OpenAI chat completion, with the model", () => {
    expect(JSON.parse(getPromptTemplate(1, "openai", target("gpt-4o-mini")))).toEqual({
      model: "gpt-4o-mini",
      ...promptTemplates[0].body,
    });
  });

  it("writes the template in the path's api family's shape", () => {
    const anthropic = JSON.parse(getPromptTemplate(1, "anthropic", target("claude-haiku-4-5")));
    expect(anthropic.model).toBe("claude-haiku-4-5");
    expect(anthropic.max_tokens).toBe(1024);
    const gemini = JSON.parse(getPromptTemplate(1, "gemini", target("gemini-2.5-flash")));
    expect(gemini.model).toBeUndefined();
    expect(gemini.contents[0]).toEqual({ role: "user", parts: [{ text: "Hello world" }] });
  });

  it("falls back to the first template", () => {
    expect(getPromptTemplate(999, "openai", target("m"))).toBe(
      getPromptTemplate(promptTemplates[0].id, "openai", target("m")),
    );
  });

  it("is empty for a path of no family", () => {
    expect(getPromptTemplate(1, null, target("m"))).toBe("");
  });

  it.each(promptTemplates)(
    "never sends OpenAI's own api max_tokens, which its reasoning models reject: $name",
    (template) => {
      const openai = { model: "gpt-6-luna", upstreamUrl: "https://api.openai.com/v1/", toolsReasoningEffort: "none" };
      const request = JSON.parse(getPromptTemplate(template.id, "openai", openai));
      // a request with tools sends the target's reasoning effort, and one without sends none.
      const expectedEffort = template.body.tools?.length ? "none" : undefined;
      expect(request.max_tokens).toBeUndefined();
      expect(request.reasoning_effort).toBe(expectedEffort);
    },
  );

  it.each(["openai", "anthropic", "cohere", "gemini"] as const)("writes every template for %s", (family) => {
    for (const template of promptTemplates) {
      expect(JSON.parse(getPromptTemplate(template.id, family, target("m")))).toBeTruthy();
    }
  });
});
