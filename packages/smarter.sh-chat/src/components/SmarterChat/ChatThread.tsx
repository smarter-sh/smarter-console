/**
 * The thread's messages, with what belongs to each: its avatar, its like and dislike, and the question that it asks. After
 * them come the running prompt's progress and banter, or the tool call that waits for the person.
 */
import { Avatar, Message } from "@chatscope/chat-ui-kit-react";
import { Fragment } from "react";

import type { PromptProgressEvent } from "@/lib/api";
import { SenderRoleEnum } from "@/lib/enums";
import { gettext } from "@/lib/i18n";
import { attachmentsOf, feedbackId, messageFactory, noteClassName } from "@/lib/messages";
import type {
  ChatConfig,
  ChatMessage,
  ContentChoice as ContentChoiceType,
  ContentChoiceAnswer,
  FeedbackVote,
  ToolDecision,
} from "@/types";
import ContentChoice from "@/components/ContentChoice";
import MessageFeedback from "@/components/MessageFeedback";
import { SentAttachments } from "@/components/SmarterChat/AttachmentChips";
import { BanterSparkleIcon } from "@/components/SmarterChat/icons";
import type { Feedback } from "@/components/SmarterChat/useFeedback";
import type { PromptState } from "@/components/SmarterChat/usePrompt";
import type { Thread } from "@/components/SmarterChat/useThread";
import ToolConfirmation from "@/components/ToolConfirmation";

/**
 * The css class of a message, by its sender. An assistant's tool calls look like the tools' responses, and an
 * Interview's notes have a style of their own.
 */
function messageClassName({ sender, metadata, originalMessage }: ChatMessage): string {
  if (sender === SenderRoleEnum.SMARTER) return noteClassName(originalMessage);
  if (sender === SenderRoleEnum.SMARTER_ERROR) return "smarter-error-message";
  if (sender === SenderRoleEnum.TOOL || sender === SenderRoleEnum.SYSTEM || metadata) return "system-message";
  return "";
}

/** A step of the running prompt, as a chat message, which is never sent to the api. */
function progressMessage(event: PromptProgressEvent) {
  return messageFactory(event.message, SenderRoleEnum.SMARTER).message;
}

export interface ChatThreadProps {
  config: ChatConfig | null;
  configError: string | null;
  thread: Thread;
  feedback: Feedback;
  prompt: PromptState;
  /** The assistant's name. */
  assistant: string;
  assistantAvatarUrl: string | null;
  userAvatarUrl: string | null;
  onVote: (messageId: string, vote: FeedbackVote | null) => void;
  onAnswer: (choice: ContentChoiceType, answer: ContentChoiceAnswer) => void;
  onDecision: (decision: ToolDecision) => void;
}

function ChatThread({
  config,
  configError,
  thread: { messages, showMetadata, isTyping, confirmation, choices },
  feedback,
  prompt: { progress, banter },
  assistant,
  assistantAvatarUrl,
  userAvatarUrl,
  onVote,
  onAnswer,
  onDecision,
}: ChatThreadProps) {
  const llmclient = config?.llmclient;
  const isReady = !!config;

  /** The avatar beside a message: the assistant's, or the user's, if the styles have one. */
  function messageAvatar(message: ChatMessage) {
    if (message.sender === SenderRoleEnum.ASSISTANT && assistantAvatarUrl) {
      return <Avatar src={assistantAvatarUrl} name={assistant} />;
    }
    if (message.sender === SenderRoleEnum.USER && userAvatarUrl) {
      return <Avatar src={userAvatarUrl} name={gettext("You")} />;
    }
    return null;
  }

  /** The like and dislike of one of the LLM's messages, if the LLMClient takes feedback, and the message has an id. */
  function messageFeedback(message: ChatMessage) {
    const settings = llmclient?.feedback;
    const messageId = feedbackId(message, settings);
    if (!settings || !messageId) return null;
    return (
      <Message.Footer>
        <MessageFeedback
          settings={settings}
          vote={feedback.votes[messageId] ?? null}
          onVote={(vote) => onVote(messageId, vote)}
          disabled={feedback.savingVote === messageId}
          failed={feedback.failedVote === messageId}
        />
      </Message.Footer>
    );
  }

  /** The files that the person sent with a message. */
  function messageAttachments(message: ChatMessage) {
    const files = attachmentsOf(message);
    if (files.length === 0) return null;
    return (
      <Message.Footer>
        <SentAttachments files={files} />
      </Message.Footer>
    );
  }

  /** The question of one of the LLM's messages, if it asks one. */
  function choiceOf(message: ChatMessage) {
    const messageId = message.originalMessage?.smarter_message_id;
    return messageId ? choices.find((each) => each.smarter_message_id === messageId) : undefined;
  }

  /**
   * The question that one of the LLM's messages asks, if it does. The LLM's message itself only calls a tool, while the
   * message of an Interview's step says the question, which then isn't repeated. A side-by-side pair of answers, an A/B
   * test's, is shown in place of the message, whose answer is one of the two.
   */
  function messageChoice(message: ChatMessage) {
    const choice = choiceOf(message);
    if (!choice) return null;
    return (
      <Message
        className="smarter-chat-choice-message"
        model={{ type: "custom", sender: SenderRoleEnum.ASSISTANT, direction: "incoming", position: "single" }}
      >
        {messageAvatar(message)}
        <Message.CustomContent>
          <ContentChoice
            // a question that the platform restored starts over.
            key={choice.status}
            choice={choice}
            feedback={llmclient?.feedback}
            onAnswer={(answer) => onAnswer(choice, answer)}
            disabled={!isReady || isTyping}
            hideQuestion={!choice.side_by_side && typeof message.content === "string" && message.content.trim() !== ""}
          />
        </Message.CustomContent>
      </Message>
    );
  }

  return (
    <>
      {configError && (
        <Message
          className="smarter-error-message"
          model={{
            message: messageFactory(configError, SenderRoleEnum.SMARTER_ERROR).message,
            direction: "incoming",
            position: "single",
            sender: SenderRoleEnum.SMARTER_ERROR,
          }}
        />
      )}
      {messages.map((message, index) => (
        <Fragment key={index}>
          {/* a side-by-side pair shows the message's answer beside another, in its place. */}
          {message.display && !choiceOf(message)?.side_by_side ? (
            <Message
              className={messageClassName(message)}
              model={{
                message: message.message,
                sentTime: message.sentTime,
                sender: message.sender,
                direction: message.direction,
                position: "single",
              }}
            >
              {messageAvatar(message)}
              {messageFeedback(message)}
              {messageAttachments(message)}
            </Message>
          ) : null}
          {messageChoice(message)}
        </Fragment>
      ))}
      {showMetadata &&
        progress.map((event, index) => (
          <Message
            key={`progress-${index}`}
            className={`smarter-progress-message ${
              index === progress.length - 1 ? "smarter-progress-message-active" : "smarter-progress-message-done"
            }`}
            model={{
              message: progressMessage(event),
              sender: SenderRoleEnum.SMARTER,
              direction: "incoming",
              position: "single",
            }}
          />
        ))}
      {confirmation && !isTyping && (
        <Message
          className="smarter-chat-confirmation-message"
          model={{
            type: "custom",
            sender: SenderRoleEnum.SMARTER,
            direction: "incoming",
            position: "single",
          }}
        >
          <Message.CustomContent>
            <ToolConfirmation
              confirmation={confirmation}
              onDecision={(answer) => onDecision(answer)}
              disabled={!isReady}
            />
          </Message.CustomContent>
        </Message>
      )}
      {isTyping && banter && (
        <Message
          className="smarter-chat-banter-message"
          model={{
            type: "custom",
            sender: SenderRoleEnum.ASSISTANT,
            direction: "incoming",
            position: "single",
          }}
        >
          {assistantAvatarUrl ? <Avatar src={assistantAvatarUrl} name={assistant} /> : null}
          <Message.CustomContent>
            <span className="smarter-chat-banter" aria-live="polite">
              <BanterSparkleIcon />
              {banter}
            </span>
          </Message.CustomContent>
        </Message>
      )}
    </>
  );
}

export default ChatThread;
