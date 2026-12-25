/**
 * The conversation as a thread of entries, for layout="thread": what the person wrote, what the assistant wrote, and each
 * of the assistant's steps, a tool call together with its result. A note says which LLMClient went to work in the background.
 * Smarter's other notes and the system prompt are left out.
 */
import type { ApiMessage, ChatMessage } from "@/types";
import type { PromptProgressEvent } from "@/lib/api";
import { prettyJson } from "@/lib/data";
import { SenderRoleEnum } from "@/lib/enums";
import { gettext, interpolate } from "@/lib/i18n";
import { convertMarkdownToHTML } from "@/lib/messages";

type ToolCall = NonNullable<ApiMessage["tool_calls"]>[number];

/** A step's state: running until its result arrives. */
export type StepState = "running" | "done" | "failed";

/** One tool call, as the thread displays it. */
export interface Step {
  type: "step";
  key: string;
  /** What the assistant does, e.g. the tool's name. */
  title: string;
  /** What it does it to, e.g. a file's path, or empty. */
  detail: string;
  state: StepState;
  /** The arguments, or empty. */
  input: string;
  /** The result, or empty until it arrives. */
  output: string;
}

/** One message, as the thread displays it. */
export interface Text {
  type: "text";
  key: string;
  message: ChatMessage;
  /** Its text, as html. */
  html: string;
}

/** The time that the LLM took before it answered, or called a tool. */
export interface Thought {
  type: "thought";
  key: string;
  seconds: number;
}

/** What an LLMClient went to work on in the background, e.g. one of App Builder's team. */
export interface Note {
  type: "note";
  key: string;
  /** Plain text, never html. */
  text: string;
  sentAt?: string;
}

export type Entry = Step | Text | Thought | Note;

/** The smarter_source of the notes that everyone sees, not only in sandbox mode. */
const TEAM_SOURCE = "team";

/** Whether a message is such a note. */
function isTeamNote(message: ChatMessage | undefined): boolean {
  return message?.sender === SenderRoleEnum.SMARTER && message.originalMessage?.smarter_source === TEAM_SOURCE;
}

/** The longest wait that is the LLM's thinking, in seconds. A longer one is a conversation that went on later. */
const MAXIMUM_THOUGHT_SECONDS = 3600;

/** The arguments that say what a step is about, the most telling first. */
const DETAIL_ARGUMENTS = ["path", "description", "summary", "query", "name", "url", "repository", "kind"];

/** The longest detail of a step, in characters. */
const MAXIMUM_DETAIL_LENGTH = 120;

function jsonObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** What a tool call is about, from its arguments: a file's path, for example, or empty. */
export function stepDetail(args: string): string {
  const values = jsonObject(args) ?? {};
  for (const name of DETAIL_ARGUMENTS) {
    const value = values[name];
    if (typeof value !== "string" || !value.trim()) continue;
    const [line] = value.trim().split("\n");
    return line.length > MAXIMUM_DETAIL_LENGTH ? `${line.slice(0, MAXIMUM_DETAIL_LENGTH)}…` : line;
  }
  return "";
}

/** Json, indented, or any other text as it is. */
function readable(text: string): string {
  return prettyJson(text) ?? text;
}

/** A tool call's arguments, one on each line as `name: value`, or as json when one has a structure of its own. */
export function inputText(args: string): string {
  const entries = Object.entries(jsonObject(args) ?? {});
  if (entries.length === 0) return args === "{}" ? "" : args;
  if (entries.some(([, value]) => typeof value === "object" && value !== null)) return readable(args);
  return entries.map(([name, value]) => `${name}: ${String(value)}`).join("\n");
}

/** The seconds from one time to another, both in milliseconds, or null if that is too long to be the LLM's thinking. */
function secondsBetween(start: number, end: number): number | null {
  const seconds = Math.round((end - start) / 1000);
  return seconds >= 0 && seconds <= MAXIMUM_THOUGHT_SECONDS ? seconds : null;
}

/**
 * How long the LLM thought before each message of its own, by the message's index: the time since the message before it,
 * e.g. a tool's result. Smarter's notes in between don't count, because some are written as the LLM's message arrives. After a
 * message that has no time, or after others worked in the background, the prompt's first note says when it started.
 */
function thoughtsOf(messages: ChatMessage[]): Map<number, number> {
  const thoughts = new Map<number, number>();
  let since: string | undefined;
  messages.forEach((message, index) => {
    const { sender, sentAt } = message;
    if (sender === SenderRoleEnum.SMARTER) {
      since = isTeamNote(message) ? undefined : (since ?? sentAt);
      return;
    }
    if (sender === SenderRoleEnum.ASSISTANT && sentAt && since) {
      const seconds = secondsBetween(Date.parse(since), Date.parse(sentAt));
      if (seconds !== null) thoughts.set(index, seconds);
    }
    since = sentAt;
  });
  return thoughts;
}

/** A length of time, e.g. 42s or 3m 5s. */
export function durationText(seconds: number): string {
  // Translators: a number of seconds. Very short.
  if (seconds < 60) return interpolate(gettext("%(seconds)ss"), { seconds });
  // Translators: minutes and seconds. Very short.
  return interpolate(gettext("%(minutes)sm %(seconds)ss"), {
    minutes: Math.floor(seconds / 60),
    seconds: seconds % 60,
  });
}

/** A tool's name as people read it: smarter_app_list_apps is "List apps", and mcp16_get_file is "Get file". */
export function toolTitle(name: string): string {
  const words = name.replace(/^(smarter_[a-z]+_|mcp\d+_)(?=.)/, "").replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Whether a tool's result, as json, says that the call failed. */
function isFailure(output: string): boolean {
  const { error, status } = jsonObject(output) ?? {};
  return Boolean(error) || status === "failed" || status === "invalid";
}

/** The text of a tool's result. */
function resultText({ content }: ApiMessage): string {
  if (typeof content === "string") return content;
  return content ? JSON.stringify(content) : "";
}

/** The step of a tool call in the thread. */
function stepOf(call: ToolCall, result: ApiMessage | undefined, key: string): Step {
  const args = call.function.arguments ?? "";
  const output = result ? resultText(result) : "";
  let state: StepState = "running";
  if (result) state = isFailure(output) ? "failed" : "done";
  return {
    type: "step",
    key,
    title: toolTitle(call.function.name),
    detail: stepDetail(args),
    state,
    input: inputText(args),
    output: readable(output),
  };
}

/** The thread's entries, in order. */
export function transcriptOf(messages: ChatMessage[]): Entry[] {
  const results = new Map<string, ApiMessage>();
  for (const { sender, originalMessage } of messages) {
    if (sender === SenderRoleEnum.TOOL && originalMessage?.tool_call_id) {
      results.set(originalMessage.tool_call_id, originalMessage);
    }
  }
  const thoughts = thoughtsOf(messages);
  const senders: string[] = [SenderRoleEnum.USER, SenderRoleEnum.ASSISTANT, SenderRoleEnum.SMARTER_ERROR];
  const entries: Entry[] = [];
  messages.forEach((message, index) => {
    if (isTeamNote(message) && message.originalMessage) {
      const text = resultText(message.originalMessage);
      entries.push({ type: "note", key: `note-${index}`, text, sentAt: message.sentAt });
      return;
    }
    if (!senders.includes(message.sender)) return;
    const calls = message.originalMessage?.tool_calls ?? [];
    // the html of a message that only calls tools is those calls, which are steps here.
    const html = message.metadata ? "" : message.message;
    const seconds = thoughts.get(index);
    if (seconds !== undefined) entries.push({ type: "thought", key: `thought-${index}`, seconds });
    entries.push({ type: "text", key: `${index}`, message, html });
    calls.forEach((call) => entries.push(stepOf(call, results.get(call.id), `${index}-${call.id}`)));
  });
  return entries;
}

/** A step of the running prompt, and when the page learned of it, in milliseconds. */
export type TimedProgressEvent = PromptProgressEvent & { receivedAt?: number };

/** The entries of the running prompt so far, from its progress: how long the LLM thought, and its steps. */
export function runningEntries(progress: TimedProgressEvent[]): (Step | Thought)[] {
  const entries: (Step | Thought)[] = [];
  // when the LLM was asked, until it answers.
  let askedAt: number | undefined;
  progress.forEach((event, index) => {
    if (event.type === "llm_request") {
      askedAt = event.receivedAt;
    } else if (event.type === "tool_requested") {
      if (askedAt !== undefined && event.receivedAt !== undefined) {
        const seconds = secondsBetween(askedAt, event.receivedAt);
        if (seconds !== null) entries.push({ type: "thought", key: `running-thought-${index}`, seconds });
      }
      // the other tools of the same answer follow without another thought.
      askedAt = undefined;
      const args = typeof event.arguments === "string" ? event.arguments : "";
      entries.push({
        type: "step",
        key: `running-${index}`,
        title: event.tool ? toolTitle(String(event.tool)) : event.message,
        detail: stepDetail(args),
        state: "running",
        input: inputText(args),
        output: "",
      });
    } else if (event.type === "tool_responded") {
      const title = toolTitle(String(event.tool));
      const isAnswered = (each: Step | Thought): each is Step =>
        each.type === "step" && each.state === "running" && each.title === title;
      const step = entries.find(isAnswered);
      if (!step) return;
      const output = typeof event.result === "string" ? event.result : "";
      step.state = isFailure(output) ? "failed" : "done";
      step.output = readable(output);
    }
  });
  return entries;
}

/** When a message was sent: the time, and the date too unless it was today. Empty if that isn't known. */
export function sentAtText(sentAt: string | undefined, now: Date = new Date()): string {
  if (!sentAt) return "";
  const date = new Date(sentAt);
  if (Number.isNaN(date.getTime())) return "";
  const isToday = date.toDateString() === now.toDateString();
  return date.toLocaleString(undefined, isToday ? { timeStyle: "short" } : { dateStyle: "medium", timeStyle: "short" });
}

/** A failure to load the chat, as html. */
export function errorHtml(error: string): string {
  return convertMarkdownToHTML(error);
}
