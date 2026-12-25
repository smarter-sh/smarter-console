/**
 * The conversation as a thread, for layout="thread": one column, in which every message has its time, and everything of
 * the assistant's a dot. A step's dot is amber while it runs, green once it is done, and red if it failed. The dots of what
 * the assistant says and thinks are gray, except those of the welcome, which are green. A line joins the parts of one answer. A step opens to show what went in and what came
 * out. See lib/transcript.ts. It has the props of ChatThread, the chat bubbles, and takes its place.
 */
import { Fragment, useEffect, useState } from "react";

import ContentChoice from "@/components/ContentChoice";
import MessageFeedback from "@/components/MessageFeedback";
import type { ChatThreadProps } from "@/components/SmarterChat/ChatThread";
import { SentAttachments } from "@/components/SmarterChat/AttachmentChips";
import ToolConfirmation from "@/components/ToolConfirmation";
import { SenderRoleEnum } from "@/lib/enums";
import { gettext, interpolate } from "@/lib/i18n";
import { attachmentsOf, feedbackId } from "@/lib/messages";
import {
  durationText,
  errorHtml,
  runningEntries,
  sentAtText,
  transcriptOf,
  type Note,
  type Step,
  type StepState,
} from "@/lib/transcript";
import type { ChatMessage } from "@/types";

/** What a step's dot says, for screen readers. */
function stateLabel(state: StepState): string {
  if (state === "running") return gettext("Running");
  if (state === "failed") return gettext("Failed");
  return gettext("Done");
}

/** What a step shows for no input, or no output, and for an output that hasn't arrived. */
const NOTHING = "—";
const PENDING = "…";

/** What went into a step, or what came out of it. The text is the LLM's or a tool's, so it is never html. */
function StepText({ label, text }: { label: string; text: string }) {
  return (
    <div className="smarter-chat-step-text">
      <span className="smarter-chat-step-label">{label}</span>
      {/* it scrolls, so the keyboard must reach it. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre tabIndex={0} aria-label={label}>
        {text}
      </pre>
    </div>
  );
}

/** One of the assistant's steps. It shows the first lines of what went in and what came out, and all of both once opened. */
function StepEntry({ step: { title, detail, state, input, output } }: { step: Step }) {
  const [isOpen, setIsOpen] = useState(false);
  const heading = (
    <>
      <strong>{title}</strong> <span className="smarter-chat-step-detail">{detail}</span>
    </>
  );
  return (
    <div className="smarter-chat-entry smarter-chat-dotted smarter-chat-step">
      <span className={`smarter-chat-dot smarter-chat-dot-${state}`} role="img" aria-label={stateLabel(state)} />
      <button
        type="button"
        className="smarter-chat-step-heading"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {heading}
      </button>
      <div className={`smarter-chat-step-box ${isOpen ? "" : "smarter-chat-step-box-clipped"}`}>
        {/* Translators: what went into a step of the assistant's, e.g. a tool's arguments. Very short. */}
        <StepText label={gettext("IN")} text={input || NOTHING} />
        {/* Translators: what came out of a step of the assistant's, a tool's result. Very short. */}
        <StepText label={gettext("OUT")} text={output || (state === "running" ? PENDING : NOTHING)} />
      </div>
    </div>
  );
}

/** How long the LLM thought before what follows. */
function ThoughtEntry({ seconds }: { seconds: number }) {
  return (
    <div className="smarter-chat-entry smarter-chat-dotted smarter-chat-thought">
      <span className="smarter-chat-dot" aria-hidden="true" />
      {interpolate(gettext("Thought for %(time)s"), { time: durationText(seconds) })}
    </div>
  );
}

/** Who went to work in the background, and on what. */
function NoteEntry({ note: { text, sentAt } }: { note: Note }) {
  const time = sentAtText(sentAt);
  return (
    <div className="smarter-chat-entry smarter-chat-dotted smarter-chat-note">
      {time && (
        <time className="smarter-chat-time" dateTime={sentAt}>
          {time}
        </time>
      )}
      <span className="smarter-chat-dot" aria-hidden="true" />
      {text}
    </div>
  );
}

/** From how many characters, or lines, a message of the person's is shown in part until they open it. */
const LONG_MESSAGE_CHARACTERS = 240;
const LONG_MESSAGE_LINES = 3;

/** What the person wrote, below the files that they sent with it. A long message shows its first lines, and all of it once opened. */
function UserEntry({ message, html }: { message: ChatMessage; html: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const { content } = message.originalMessage ?? {};
  const text = typeof content === "string" ? content : html;
  const isLong = text.length > LONG_MESSAGE_CHARACTERS || text.trim().split("\n").length > LONG_MESSAGE_LINES;
  const body = (
    // messageFactory() escapes the person's text.
    <div className="cs-message__html-content" dangerouslySetInnerHTML={{ __html: html }} />
  );
  return (
    <div className={`smarter-chat-entry-user ${isLong && !isOpen ? "smarter-chat-entry-clipped" : ""}`}>
      <SentAttachments files={attachmentsOf(message)} />
      {body}
      {isLong && (
        <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? gettext("Show less") : gettext("Show more")}
        </button>
      )}
    </div>
  );
}

/** How long each word of the working line shows, in milliseconds. */
const WORKING_WORD_MS = 4000;

/** What the assistant is up to while its prompt runs, in one word at a time. */
function workingWords(): string[] {
  return [
    gettext("Thinking…"),
    gettext("Considering…"),
    gettext("Sketching…"),
    gettext("Weighing…"),
    gettext("Composing…"),
    gettext("Assembling…"),
    gettext("Polishing…"),
  ];
}

/** The last line of the thread while a prompt runs. */
function WorkingEntry() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setIndex((previous) => previous + 1), WORKING_WORD_MS);
    return () => window.clearInterval(timer);
  }, []);
  const words = workingWords();
  return (
    <div className="smarter-chat-working" role="status" aria-label={gettext("Working…")}>
      <span className="smarter-chat-working-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span aria-hidden="true">{words[index % words.length]}</span>
    </div>
  );
}

/** An error, e.g. a prompt that failed. */
function ErrorEntry({ html }: { html: string }) {
  return (
    <div className="smarter-chat-entry smarter-chat-entry-error" role="alert">
      <span className="smarter-chat-dot smarter-chat-dot-failed" aria-hidden="true" />
      <div className="cs-message__html-content" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

function ChatTranscript({
  config,
  configError,
  thread: { messages, isTyping, confirmation, choices },
  feedback,
  prompt: { progress },
  onVote,
  onAnswer,
  onDecision,
}: ChatThreadProps) {
  const llmclient = config?.llmclient;
  const isReady = !!config;

  /** The like and dislike of one of the LLM's messages, if the LLMClient takes feedback. */
  function voteButtons(message: ChatMessage) {
    const settings = llmclient?.feedback;
    const messageId = feedbackId(message, settings);
    if (!settings || !messageId) return null;
    return (
      <MessageFeedback
        settings={settings}
        vote={feedback.votes[messageId] ?? null}
        onVote={(vote) => onVote(messageId, vote)}
        disabled={feedback.savingVote === messageId}
        failed={feedback.failedVote === messageId}
      />
    );
  }

  /** A message, and the question that it asks, if it does. */
  function textEntry(message: ChatMessage, html: string) {
    const messageId = message.originalMessage?.smarter_message_id;
    const choice = messageId ? choices.find((each) => each.smarter_message_id === messageId) : undefined;
    const time = sentAtText(message.sentAt);
    const isUser = message.sender === SenderRoleEnum.USER;
    // a side-by-side pair shows the message's answer beside another, in its place.
    const text = choice?.side_by_side ? "" : html;
    const timeElement = time && (
      <time className="smarter-chat-time" dateTime={message.sentAt}>
        {time}
      </time>
    );
    if (message.sender === SenderRoleEnum.SMARTER_ERROR) return <ErrorEntry html={html} />;
    if (isUser) {
      return (
        <>
          {timeElement}
          <UserEntry message={message} html={text} />
        </>
      );
    }
    return (
      <>
        {text && (
          <div className="smarter-chat-entry smarter-chat-dotted">
            {timeElement}
            <span
              className={`smarter-chat-dot ${message.isWelcome ? "smarter-chat-dot-done" : ""}`}
              aria-hidden="true"
            />
            {/* messageFactory() sanitizes the assistant's html. */}
            <div className="cs-message__html-content" dangerouslySetInnerHTML={{ __html: text }} />
            {voteButtons(message)}
          </div>
        )}
        {choice && (
          <div className="smarter-chat-entry">
            <ContentChoice
              // a question that the platform restored starts over.
              key={choice.status}
              choice={choice}
              feedback={llmclient?.feedback}
              onAnswer={(answer) => onAnswer(choice, answer)}
              disabled={!isReady || isTyping}
              hideQuestion={!choice.side_by_side && text !== ""}
            />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="smarter-chat-transcript">
      {configError && <ErrorEntry html={errorHtml(configError)} />}
      {transcriptOf(messages).map((entry) => {
        if (entry.type === "step") return <StepEntry key={entry.key} step={entry} />;
        if (entry.type === "note") return <NoteEntry key={entry.key} note={entry} />;
        if (entry.type === "thought") return <ThoughtEntry key={entry.key} seconds={entry.seconds} />;
        return <Fragment key={entry.key}>{textEntry(entry.message, entry.html)}</Fragment>;
      })}
      {runningEntries(progress).map((entry) => {
        if (entry.type === "thought") return <ThoughtEntry key={entry.key} seconds={entry.seconds} />;
        return <StepEntry key={entry.key} step={entry} />;
      })}
      {confirmation && !isTyping && (
        <div className="smarter-chat-entry">
          <ToolConfirmation confirmation={confirmation} onDecision={onDecision} disabled={!isReady} />
        </div>
      )}
      {isTyping && <WorkingEntry />}
    </div>
  );
}

export default ChatTranscript;
