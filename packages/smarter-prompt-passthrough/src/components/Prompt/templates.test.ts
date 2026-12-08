import { describe, expect, it } from "vitest";

import getPromptTemplate, { promptTemplates } from "./templates";

describe("getPromptTemplate", () => {
  it("writes the template as an OpenAI chat completion, with the model", () => {
    expect(JSON.parse(getPromptTemplate(1, "openai", "gpt-4o-mini"))).toEqual({
      model: "gpt-4o-mini",
      ...promptTemplates[0].body,
    });
  });

  it("writes the template in the path's api family's shape", () => {
    const anthropic = JSON.parse(getPromptTemplate(1, "anthropic", "claude-haiku-4-5"));
    expect(anthropic.model).toBe("claude-haiku-4-5");
    expect(anthropic.max_tokens).toBe(1024);
    const gemini = JSON.parse(getPromptTemplate(1, "gemini", "gemini-2.5-flash"));
    expect(gemini.model).toBeUndefined();
    expect(gemini.contents[0]).toEqual({ role: "user", parts: [{ text: "Hello world" }] });
  });

  it("falls back to the first template", () => {
    expect(getPromptTemplate(999, "openai", "m")).toBe(getPromptTemplate(promptTemplates[0].id, "openai", "m"));
  });

  it("is empty for a path of no family", () => {
    expect(getPromptTemplate(1, null, "m")).toBe("");
  });

  it.each(["openai", "anthropic", "cohere", "gemini"] as const)("writes every template for %s", (family) => {
    for (const template of promptTemplates) {
      expect(JSON.parse(getPromptTemplate(template.id, family, "m"))).toBeTruthy();
    }
  });
});
