/**
 * The conversation's thread: its messages, the questions and the tool call that wait for the person, how far they are
 * through the LLMClient's Interview, and whether it displays Smarter's own messages (sandbox mode) or only the conversation (production mode).
 */
import { useEffect, useState } from "react";

import { isContentChoice } from "@/lib/contentChoice";
import { interviewOf } from "@/lib/interview";
import { MetadataRolesEnum, SenderRoleEnum } from "@/lib/enums";
import { chatInit, messageFactory, toggleMetadataMessages } from "@/lib/messages";
import type {
  ChatConfig,
  ChatMessage,
  ContentChoice,
  InterviewProgress,
  ProviderRequest,
  SmarterChatProps,
  ToolConfirmation as ToolConfirmationType,
} from "@/types";

/** The questions with options that the LLM asked in the session, from its configuration. */
export function choicesOf(config: ChatConfig): ContentChoice[] {
  return (config.history?.content_choices ?? [])
    .map(({ smarter_content_choice: choice }) => choice)
    .filter((choice) => isContentChoice(choice));
}

/** The session's thread, as its configuration has it: the welcome, the system role, the examples and the history. */
export function threadOf(config: ChatConfig): ChatMessage[] {
  const { llmclient } = config;
  return chatInit(
    llmclient.app_welcome_message ?? "",
    llmclient.default_system_role ?? "",
    llmclient.app_example_prompts,
    config.history?.chat_history,
  );
}

/** What to display for a failure. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function useThread({ toggleMetadata = false, onModeChange }: SmarterChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // sandbox mode, which displays the backend's own messages, is where the mode toggle is. Without it,
  // e.g. on a page that embeds the chat, the thread is the conversation, as the LLMClient's users see it.
  const [showMetadata, setShowMetadata] = useState(toggleMetadata);
  // whether a prompt runs.
  const [isTyping, setIsTyping] = useState(false);
  // the tool call that the last prompt paused for, until the user allows or denies it, or until one of the
  // LLMClient's approvers decides it (waitsFor "approver").
  const [confirmation, setConfirmation] = useState<ToolConfirmationType | null>(null);
  // the LLM's questions that have options to pick from, the last of which may wait for the person's answer.
  const [choices, setChoices] = useState<ContentChoice[]>([]);
  // how far the person is through the LLMClient's Interview, a survey or a quiz, if the session started one.
  const [interview, setInterview] = useState<InterviewProgress | null>(null);
  // the conversation, as the request body that Smarter sent to the LLM provider for the latest prompt, which sandbox
  // mode downloads. The workbench's prompts return it.
  const [providerRequest, setProviderRequest] = useState<ProviderRequest | null>(null);

  // the page follows the mode.
  useEffect(() => {
    onModeChange?.(showMetadata);
  }, [showMetadata, onModeChange]);

  /** Displays a session's thread, as its configuration has it. Returns the thread. */
  const restore = (config: ChatConfig): ChatMessage[] => {
    const thread = threadOf(config);
    setMessages(toggleMetadataMessages(thread, toggleMetadata, MetadataRolesEnum));
    setShowMetadata(toggleMetadata);
    setIsTyping(false);
    // a tool call that waits for one of the LLMClient's approvers still waits after a reload.
    setConfirmation(config.history?.approval ?? null);
    setChoices(choicesOf(config));
    // a run that the person left resumes where it was: its step that waits is among the choices.
    setInterview(interviewOf(config));
    setProviderRequest(null);
    return thread;
  };

  /**
   * Displays the session's thread again, as its configuration has it, in the mode that the person chose: after an
   * approver decided the tool call that waited, a worker finished the prompt, and its messages are in the history.
   */
  const resume = (config: ChatConfig) => {
    const thread = threadOf(config);
    setMessages(toggleMetadataMessages(thread, showMetadata, MetadataRolesEnum));
    setConfirmation(config.history?.approval ?? null);
    setChoices(choicesOf(config));
    setInterview(interviewOf(config));
  };

  /** Adds a failure to the thread, as an error message. */
  const addError = (error: unknown) => {
    const message = messageFactory(errorText(error), SenderRoleEnum.SMARTER_ERROR);
    setMessages((previous) => [...previous, message]);
  };

  /** Switches to sandbox mode (show) or production mode. The current mode's option does nothing. */
  const setMode = (show: boolean) => {
    if (show === showMetadata) return;
    setShowMetadata(show);
    setMessages((previous) => toggleMetadataMessages(previous, show, MetadataRolesEnum));
  };

  /** Replaces a question with the same one, as the platform returned it, e.g. once the person answered it. */
  const replaceChoice = (choice: ContentChoice) => {
    setChoices((previous) =>
      previous.map((each) => (each.smarter_message_id === choice.smarter_message_id ? choice : each)),
    );
  };

  return {
    messages,
    setMessages,
    showMetadata,
    setMode,
    isTyping,
    setIsTyping,
    confirmation,
    setConfirmation,
    choices,
    setChoices,
    replaceChoice,
    interview,
    setInterview,
    providerRequest,
    setProviderRequest,
    restore,
    resume,
    addError,
  };
}

export type Thread = ReturnType<typeof useThread>;
