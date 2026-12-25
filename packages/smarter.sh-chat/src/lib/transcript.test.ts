import { describe, expect, it } from "vitest";

import { SenderRoleEnum } from "@/lib/enums";
import {
  durationText,
  inputText,
  runningEntries,
  sentAtText,
  stepDetail,
  transcriptOf,
  type Step,
} from "@/lib/transcript";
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

  it("shows who went to work in the background, and doesn't count their time as the LLM's thinking", () => {
    const at = (time: string, each: ChatMessage): ChatMessage => ({ ...each, sentAt: `2026-12-25T10:${time}Z` });
    const note = { content: "App Builder Writer is writing <b>it</b>.", smarter_source: "team" };
    const entries = transcriptOf([
      at("00:00", message(SenderRoleEnum.ASSISTANT, "<p>Started</p>")),
      at("00:05", message("smarter", "html", note)),
      at("06:00", message(SenderRoleEnum.ASSISTANT, "<p>Done</p>")),
    ]);
    expect(entries.map(({ type }) => type)).toEqual(["text", "note", "text"]);
    expect(entries[1]).toMatchObject({ text: note.content, sentAt: "2026-12-25T10:00:05Z" });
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
    expect(seconds(asked, at(SenderRoleEnum.ASSISTANT, "2026-12-24T17:30:00Z"))).toEqual([0]);
    expect(seconds(asked, at(SenderRoleEnum.ASSISTANT, "2026-12-25T17:30:00Z"))).toEqual([]);
    expect(seconds(asked, at(SenderRoleEnum.ASSISTANT))).toEqual([]);
    expect(seconds(at(SenderRoleEnum.ASSISTANT, "2026-12-24T17:30:00Z"))).toEqual([]);
  });
});

describe("runningEntries", () => {
  it("runs a step until its tool responds", () => {
    const events = [
      { type: "tool_requested", message: "", tool: "apply", arguments: '{"summary":"All"}' },
      { type: "tool_requested", message: "Searching" },
      { type: "tool_requested", message: "", tool: "check", arguments: "{}" },
      { type: "tool_responded", message: "", tool: "apply", result: "Applied." },
      { type: "tool_responded", message: "", tool: "check", result: '{"status":"failed"}' },
      { type: "tool_responded", message: "", tool: "other" },
    ] as unknown as Parameters<typeof runningEntries>[0];
    const steps = runningEntries(events).filter((entry): entry is Step => entry.type === "step");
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

describe("the LLM's thinking", () => {
  const at = (time: string, each: ChatMessage): ChatMessage => ({ ...each, sentAt: `2026-12-25T10:${time}Z` });
  const thoughts = (entries: ReturnType<typeof transcriptOf>) =>
    entries.flatMap((entry) => (entry.type === "thought" ? [entry.seconds] : []));

  it("is counted from the last result, whatever notes came with the LLM's message", () => {
    const calls = { tool_calls: [call("1", "work", "{}")] } as Partial<ApiMessage>;
    const entries = transcriptOf([
      message(SenderRoleEnum.USER, "Build it"),
      at("00:00", message("smarter", "the prompt starts")),
      at("00:06", message("smarter", "charges")),
      at("00:06", message(SenderRoleEnum.ASSISTANT, "", calls, true)),
      at("00:07", message(SenderRoleEnum.TOOL, "", { tool_call_id: "1", content: "ok" })),
      at("00:07", message(SenderRoleEnum.ASSISTANT, "<p>Done</p>")),
    ]);
    expect(thoughts(entries)).toEqual([6, 0]);
  });

  it("shows while the prompt runs, once for the tools of one answer", () => {
    const events = [
      { type: "llm_request", message: "", receivedAt: 1000 },
      { type: "tool_requested", message: "", tool: "read", receivedAt: 5000 },
      { type: "tool_requested", message: "", tool: "write", receivedAt: 5000 },
      { type: "llm_request", message: "", receivedAt: 6000 },
      { type: "tool_requested", message: "", tool: "check", receivedAt: 7100 },
    ];
    expect(runningEntries(events).map((entry) => (entry.type === "thought" ? entry.seconds : entry.title))).toEqual([
      4,
      "Read",
      "Write",
      1,
      "Check",
    ]);
  });

  it.each([
    [0, "0s"],
    [42, "42s"],
    [185, "3m 5s"],
  ])("shows %i seconds as %s", (seconds, text) => {
    expect(durationText(seconds)).toBe(text);
  });
});
