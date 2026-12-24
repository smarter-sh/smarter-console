import { describe, expect, it } from "vitest";

import { SenderRoleEnum } from "@/lib/enums";
import { inputText, runningSteps, sentAtText, stepDetail, transcriptOf, type Step } from "@/lib/transcript";
import type { ApiMessage, ChatMessage } from "@/types";

function message(
  sender: string,
  text: string,
  originalMessage: Partial<ApiMessage> = {},
  metadata = false,
): ChatMessage {
  return {
    message: text,
    direction: "incoming",
    sender,
    originalMessage: originalMessage as ApiMessage,
    ...(metadata ? { metadata: {} } : {}),
  } as unknown as ChatMessage;
}

const call = (id: string, name: string, args: string) => ({
  id,
  type: "function",
  function: { name, arguments: args },
});

describe("transcriptOf", () => {
  it("pairs each tool call with its result, and leaves out notes and the system prompt", () => {
    const entries = transcriptOf([
      message("system", "You are"),
      message(SenderRoleEnum.USER, "Hi"),
      message(
        SenderRoleEnum.ASSISTANT,
        "<p>calls</p>",
        {
          tool_calls: [
            call("1", "smarter_app_read_file", '{"path":"docs/Design.md"}'),
            call("2", "mcp16_apply", "{}"),
            call("3", "slow", "not json"),
          ],
        } as Partial<ApiMessage>,
        true,
      ),
      message(SenderRoleEnum.TOOL, "", { tool_call_id: "1", name: "Reading a file", content: "# Plan" }),
      message(SenderRoleEnum.TOOL, "", { tool_call_id: "2", content: '{"error":"refused"}' }),
      message("smarter", "a note"),
      message(SenderRoleEnum.ASSISTANT, "<p>Done</p>"),
    ]);
    const steps = entries.filter((entry): entry is Step => entry.type === "step");
    expect(entries.flatMap((entry) => (entry.type === "text" ? [entry.html] : []))).toEqual(["Hi", "", "<p>Done</p>"]);
    expect(steps.map(({ title, detail, state }) => [title, detail, state])).toEqual([
      ["Read file", "docs/Design.md", "done"],
      ["Apply", "", "failed"],
      ["Slow", "", "running"],
    ]);
    expect(steps[0].output).toBe("# Plan");
    expect(steps[1].input).toBe("");
  });
});

describe("a step's detail", () => {
  it("is the first line of the most telling argument, cut short", () => {
    expect(stepDetail('{"name":"x","path":"a.yaml"}')).toBe("a.yaml");
    expect(stepDetail('{"query":"first\\nsecond"}')).toBe("first");
    expect(stepDetail(JSON.stringify({ name: "x".repeat(200) }))).toHaveLength(121);
    expect(stepDetail('{"count":1}')).toBe("");
    expect(stepDetail("[]")).toBe("");
  });
});

describe("a step's input", () => {
  it("is a line for each argument, or json when one has a structure", () => {
    expect(inputText('{"path":"a.yaml","limit":5}')).toBe("path: a.yaml\nlimit: 5");
    expect(inputText('{"records":[]}')).toContain('"records": []');
    expect(inputText("{}")).toBe("");
    expect(inputText("not json")).toBe("not json");
  });
});

describe("a thought", () => {
  const at = (sender: string, sentAt?: string) => ({ ...message(sender, "text"), sentAt }) as ChatMessage;

  it("is the time between a message and the LLM's answer, when both are known", () => {
    const seconds = (...messages: ChatMessage[]) =>
      transcriptOf(messages).flatMap((entry) => (entry.type === "thought" ? [entry.seconds] : []));
    const asked = at(SenderRoleEnum.USER, "2026-12-24T17:30:00Z");
    expect(seconds(asked, at(SenderRoleEnum.ASSISTANT, "2026-12-24T17:30:04Z"))).toEqual([4]);
    expect(seconds(asked, at(SenderRoleEnum.ASSISTANT, "2026-12-24T17:30:00Z"))).toEqual([]);
    expect(seconds(asked, at(SenderRoleEnum.ASSISTANT, "2026-12-25T17:30:00Z"))).toEqual([]);
    expect(seconds(asked, at(SenderRoleEnum.ASSISTANT))).toEqual([]);
    expect(seconds(at(SenderRoleEnum.ASSISTANT, "2026-12-24T17:30:00Z"))).toEqual([]);
  });
});

describe("runningSteps", () => {
  it("runs a step until its tool responds", () => {
    const events = [
      { type: "tool_requested", message: "", tool: "apply", arguments: '{"summary":"All"}' },
      { type: "tool_requested", message: "Searching" },
      { type: "tool_requested", message: "", tool: "check", arguments: "{}" },
      { type: "tool_responded", message: "", tool: "apply", result: "Applied." },
      { type: "tool_responded", message: "", tool: "check", result: '{"status":"failed"}' },
      { type: "tool_responded", message: "", tool: "other" },
    ] as unknown as Parameters<typeof runningSteps>[0];
    const steps = runningSteps(events);
    expect(steps.map(({ title, detail, state }) => [title, detail, state])).toEqual([
      ["Apply", "All", "done"],
      ["Searching", "", "running"],
      ["Check", "", "failed"],
    ]);
    expect(steps[0].output).toBe("Applied.");
  });
});

describe("sentAtText", () => {
  it("adds the date, unless it is today", () => {
    const now = new Date("2026-12-24T18:00:00Z");
    const today = sentAtText("2026-12-24T17:30:00Z", now);
    expect(today).toMatch(/30/);
    expect(today).not.toMatch(/2026/);
    expect(sentAtText("2026-12-01T17:30:00Z", now)).toMatch(/2026/);
    expect(sentAtText(undefined)).toBe("");
    expect(sentAtText("soon")).toBe("");
  });
});
