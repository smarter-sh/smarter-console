/**
 * Prompts: sending the person's new message or their answer to the LLMClient, and adding the response's messages to the
 * thread. The platform keeps the session's thread, so only the new message is sent. While one runs, its progress, and the assistant's banter. See lib/banter.ts.
 */
import { useEffect, useState } from "react";

import { loggerPrefix } from "@/const";
import { fetchPrompt, type PromptProgressEvent } from "@/lib/api";
import { BANTER_DELAY_MS, BANTER_INTERVAL_MS, idleBanter } from "@/lib/banter";
import { answerText, settleChoices, waitingText } from "@/lib/contentChoice";
import { MetadataRolesEnum, SenderRoleEnum } from "@/lib/enums";
import { chatMessages2RequestMessages, isMetadataMessage, messageFactory } from "@/lib/messages";
import { UserChangedError } from "@/lib/userToken";
import type { Attachment, ChatConfig, ChatMessage, ContentChoice, ContentChoiceAnswer, ToolDecision } from "@/types";
import type { ChatSession } from "@/components/SmarterChat/useChatSession";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import { choicesOf, type Thread } from "@/components/SmarterChat/useThread";

interface PromptOptions {
  configuration: Configuration;
  thread: Thread;
  startChat: ChatSession["startChat"];
  /** Whether to display the prompt's progress as it runs. */
  streamProgress: boolean;
  /** Whether the assistant replies with idle banter while a slow prompt runs. */
  hasBanter: boolean;
  /** Whether the page asks for the configuration's diagnostic parts, which every prompt changes. */
  verbose: boolean;
}

export function usePrompt({ configuration, thread, startChat, streamProgress, hasBanter, verbose }: PromptOptions) {
  const { config, cookies, context, debug, refreshConfig, sessionUser, leaveSession, markStale } = configuration;
  const { messages, choices, showMetadata, isTyping, setMessages, setIsTyping, setConfirmation, setChoices } = thread;
  const { setInterview, setProviderRequest, addError } = thread;
  const [progress, setProgress] = useState<PromptProgressEvent[]>([]);
  // the assistant's bubble of idle banter, while a prompt runs. It's never part of the thread, nor sent to the api.
  // See lib/banter.ts.
  const [banter, setBanter] = useState<string | null>(null);

  // while a prompt runs, its first line of banter after BANTER_DELAY_MS, then a new one every BANTER_INTERVAL_MS,
  // whatever its progress events. runPrompt() removes the bubble when the prompt finishes.
  useEffect(() => {
    if (!isTyping || !hasBanter) return undefined;
    let interval: ReturnType<typeof setInterval> | undefined;
    const delay = setTimeout(() => {
      setBanter(idleBanter());
      interval = setInterval(() => setBanter(idleBanter()), BANTER_INTERVAL_MS);
    }, BANTER_DELAY_MS);
    return () => {
      clearTimeout(delay);
      clearInterval(interval);
    };
  }, [isTyping, hasBanter]);

  /**
   * The page's user has changed: leaves the last user's chat, and starts, or restores, this one's. A message that the
   * new user has typed is sent in it.
   */
  async function switchUser(text?: string) {
    leaveSession();
    setMessages([]);
    const chat = await startChat();
    if (!chat || !text) return;
    await runPrompt([...chat.messages, messageFactory(text, SenderRoleEnum.USER)], { chatConfig: chat.config });
  }

  /** Asks the platform which of the LLM's questions still waits, after an answer to one failed. */
  async function restoreChoices() {
    try {
      setChoices(choicesOf(await refreshConfig()));
    } catch (error) {
      console.error(`${loggerPrefix} Failed to refresh:`, error);
    }
  }

  /**
   * Sends a prompt, and adds its messages to the thread.
   *
   * @param newThread The thread, with the user's new message.
   * @param options.decision The user's answer to the tool call that the last prompt paused for.
   * @param options.answer The user's answer to the question that the last prompt ended with, which their message says too.
   * @param options.text The new message, which is sent again in their own chat if the page's user has changed.
   * @param options.attachments The files that the message is sent with.
   * @param options.chatConfig The chat's configuration, if it has only just loaded.
   */
  async function runPrompt(
    newThread: ChatMessage[],
    {
      decision,
      answer,
      text,
      attachments = [],
      chatConfig = config,
    }: {
      decision?: ToolDecision;
      answer?: ContentChoiceAnswer;
      text?: string;
      attachments?: Attachment[];
      chatConfig?: ChatConfig | null;
    },
  ) {
    if (!chatConfig) return;
    setMessages(newThread);
    setConfirmation(null);
    setChoices((previous) => settleChoices(previous, answer));
    setIsTyping(true);
    setProgress([]);
    const onProgress = streamProgress
      ? (event: PromptProgressEvent) => {
          debug("prompt progress", event);
          setProgress((previous) => [...previous, { ...event, receivedAt: Date.now() }]);
        }
      : undefined;
    try {
      // the thread's last user message: the new message, or, for a decision, the message of the prompt that it continues.
      const lastUserMessage = newThread.findLast((message) => message.sender === SenderRoleEnum.USER);
      const requestMessages = chatMessages2RequestMessages(lastUserMessage ? [lastUserMessage] : []);
      const user = sessionUser();
      const result = await fetchPrompt(
        chatConfig,
        requestMessages,
        cookies,
        context,
        onProgress,
        decision,
        user,
        answer,
        attachments.map(({ token }) => token),
      );
      const responseMessages = result.messages.map((message) => {
        const chatMessage = messageFactory(message.content, message.role, message);
        const hidden = isMetadataMessage(chatMessage, MetadataRolesEnum) && !showMetadata;
        return hidden ? { ...chatMessage, display: false } : chatMessage;
      });
      setMessages((previous) => [...previous, ...responseMessages]);
      setConfirmation(result.confirmation ?? null);
      const { contentChoice, interview } = result;
      if (contentChoice) setChoices((previous) => [...previous, contentChoice]);
      if (interview) setInterview(interview);
      if (result.providerRequest) setProviderRequest(result.providerRequest);
      // the platform may not have taken the answer, and then the question still waits for one.
      if (answer && result.error) await restoreChoices();
      debug("prompt response", result);
      // the prompt changed the session's history: its tool calls, if the page asks for them, or else
      // when it next does.
      if (verbose) {
        await refreshConfig().catch((error) => console.error(`${loggerPrefix} Failed to refresh:`, error));
      } else {
        markStale();
      }
    } catch (error) {
      if (error instanceof UserChangedError) {
        debug("the page's user has changed");
        await switchUser(text);
        return;
      }
      console.error(`${loggerPrefix} Prompt failed:`, error);
      addError(error);
      if (answer) await restoreChoices();
    } finally {
      setIsTyping(false);
      setProgress([]);
      setBanter(null);
    }
  }

  /**
   * Adds the user's new message to the thread, and sends it to the prompt api. A tool call that waits is declined. If a text
   * question waits, e.g. a step of the LLMClient's Interview, the message is its answer, and any other question is
   * skipped. The message may come with files.
   */
  async function sendMessage(text: string, attachments: Attachment[] = []) {
    const newThread = [...messages, { ...messageFactory(text, SenderRoleEnum.USER), attachments }];
    const textChoice = waitingText(choices);
    const answer = textChoice
      ? { smarter_message_id: textChoice.smarter_message_id, picks: [], other: text }
      : undefined;
    await runPrompt(newThread, { text, answer, attachments });
  }

  /** Answers the tool call that the last prompt paused for, which continues that prompt. */
  async function answerConfirmation(decision: ToolDecision) {
    debug("tool call confirmation", decision);
    await runPrompt(messages, { decision });
  }

  /** Answers the LLM's question, with a message that says in words what the person picked. */
  async function answerChoice(choice: ContentChoice, answer: ContentChoiceAnswer) {
    debug("answer", answer);
    const newThread = [...messages, messageFactory(answerText(choice, answer), SenderRoleEnum.USER)];
    await runPrompt(newThread, { answer });
  }

  return { progress, banter, sendMessage, answerConfirmation, answerChoice, switchUser };
}

export type PromptState = ReturnType<typeof usePrompt>;
