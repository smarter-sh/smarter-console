/**
 * A question that the LLM asks, with options to pick from. Once the person has answered or skipped it, it stays in the
 * thread, with their picks marked.
 *
 * - A pair: two things side by side, or one above the other in a narrow chat. The person picks one with its like
 *   button, or by swiping it to the right. Disliking one, or swiping it to the left, picks the other. They can also
 *   pick both, or neither, or, where the question allows it, answer that they have no opinion either way. The LLMClient's feedback settings turn on the buttons and the swipes, as they do for the
 *   LLM's answers. See components/MessageFeedback.
 * - A multiple choice question: 2 to 10 options, of which the person picks as many as the question allows, and possibly
 *   an answer of their own.
 *
 * The steps of an LLMClient's Interview are questions too, of four more kinds:
 *
 * - A rating: a row of numbers, from 1 to the step's scale, of which the person picks one.
 * - A text: an answer in the person's own words, which they write in the chat's message box.
 * - A content: something to read, which asks nothing. The person continues when they have read it.
 * - A check, in a checklist: pass, fail or doesn't apply, and a note, which a failure needs. See Check.
 *
 * An order's items are a multiple choice question whose options have prices and quantities: see Order.
 *
 * An Interview's message says the question itself, so the question isn't repeated beneath it: see hideQuestion.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { SenderRoleEnum } from "@/lib/enums";
import { gettext, interpolate } from "@/lib/i18n";
import { messageFactory } from "@/lib/messages";
import { isOrder } from "@/lib/orders";
import { hasFinePointer, listenForSwipes } from "@/lib/swipe";
import type {
  ContentChoice as ContentChoiceType,
  ContentChoiceAnswer,
  ContentChoiceOption,
  FeedbackSettings,
} from "@/types";
import { DislikeIcon, LikeIcon } from "@/components/SmarterChat/icons";
import Check from "@/components/ContentChoice/Check";
import Order from "@/components/ContentChoice/Order";
import "@/components/ContentChoice/styles.css";

interface ContentChoiceProps {
  choice: ContentChoiceType;
  /** Called with the person's answer. */
  onAnswer: (answer: ContentChoiceAnswer) => void;
  /** How the person likes and dislikes, which is how they pick one of a pair. */
  feedback?: FeedbackSettings | null;
  /** true while a prompt runs, so that the question can't be answered twice. */
  disabled?: boolean;
  /** true when the message that asks the question already says it, as an Interview's step does. */
  hideQuestion?: boolean;
}

interface QuestionProps {
  choice: ContentChoiceType;
  isOpen: boolean;
  onPick: (picks: number[], other?: string) => void;
  /** Called when the person has no opinion either way about a pair. */
  onNoOpinion?: () => void;
}

interface PairOptionProps {
  option: ContentChoiceOption;
  isPicked: boolean;
  isOpen: boolean;
  hasButtons: boolean;
  hasSwipes: boolean;
  onLike: () => void;
  onDislike: () => void;
}

/** One of a pair: its title, its content, and its like and dislike buttons. */
function PairOption({ option, isPicked, isOpen, hasButtons, hasSwipes, onLike, onDislike }: PairOptionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onLike, onDislike });
  useEffect(() => {
    handlers.current = { onLike, onDislike };
  });
  const isSwiped = isOpen && hasSwipes;
  useEffect(() => {
    if (!ref.current || !isSwiped) return undefined;
    return listenForSwipes(ref.current, (direction) => {
      if (direction === "right") handlers.current.onLike();
      else handlers.current.onDislike();
    });
  }, [isSwiped]);

  const { title } = option;
  // Translators: the button that picks one of two things which are shown side by side.
  const likeLabel = interpolate(gettext("I prefer %(option)s"), { option: title });
  // Translators: the button that picks the other one of two things which are shown side by side.
  const dislikeLabel = interpolate(gettext("I prefer the other one to %(option)s"), { option: title });
  // the LLM's markdown, as sanitized html.
  const html = messageFactory(option.content ?? "", SenderRoleEnum.ASSISTANT).message;
  return (
    <div
      ref={ref}
      role="group"
      aria-label={title}
      className={`smarter-chat-pair-option ${isPicked ? "smarter-chat-choice-picked" : ""}`}
    >
      <p className="smarter-chat-pair-title" dir="auto">
        {title}
      </p>
      <div className="smarter-chat-pair-content" dangerouslySetInnerHTML={{ __html: html }} />
      {isPicked && <p className="smarter-chat-choice-mark">{gettext("Your choice")}</p>}
      {isOpen && hasButtons && (
        <div className="smarter-chat-pair-buttons">
          <button type="button" aria-label={likeLabel} title={likeLabel} onClick={onLike}>
            <LikeIcon filled={false} />
          </button>
          <button type="button" aria-label={dislikeLabel} title={dislikeLabel} onClick={onDislike}>
            <DislikeIcon filled={false} />
          </button>
        </div>
      )}
    </div>
  );
}

function Pair({
  choice,
  isOpen,
  onPick,
  onNoOpinion,
  feedback,
}: QuestionProps & { feedback?: FeedbackSettings | null }) {
  const [isMouse] = useState(hasFinePointer);
  const hasSwipes = !!feedback?.swipe;
  // without swipes, or a finger to swipe with, the buttons are the only way to pick one.
  const hasButtons = !!feedback?.buttons || isMouse || !hasSwipes;
  const picks = choice.answer?.picks ?? [];
  return (
    <>
      <div className="smarter-chat-pair">
        {choice.options.map((option, index) => {
          const number = index + 1;
          const other = number === 1 ? 2 : 1;
          return (
            <PairOption
              key={number}
              option={option}
              isPicked={picks.includes(number)}
              isOpen={isOpen}
              hasButtons={hasButtons}
              hasSwipes={hasSwipes}
              onLike={() => onPick([number])}
              onDislike={() => onPick([other])}
            />
          );
        })}
      </div>
      {isOpen && (
        <div className="smarter-chat-choice-actions">
          <button type="button" onClick={() => onPick([1, 2])}>
            {/* Translators: the person likes both of two things which are shown side by side. */}
            {gettext("Both")}
          </button>
          <button type="button" onClick={() => onPick([])}>
            {/* Translators: the person likes neither of two things which are shown side by side. */}
            {gettext("Neither")}
          </button>
          {choice.allow_no_opinion && onNoOpinion && (
            <button type="button" onClick={onNoOpinion}>
              {/* Translators: the person has no opinion either way about two things which are shown side by side. */}
              {gettext("No opinion")}
            </button>
          )}
        </div>
      )}
      {choice.answer?.no_opinion && <p className="smarter-chat-choice-mark">{gettext("No opinion either way")}</p>}
      {isOpen && hasSwipes && !isMouse && (
        <p className="smarter-chat-choice-hint">{gettext("Swipe the one you prefer to the right.")}</p>
      )}
    </>
  );
}

/** How many options the person may pick. */
function picksHint(least: number, most: number): string {
  if (most === 1) return gettext("Pick one.");
  if (least === most) return interpolate(gettext("Pick %(count)s."), { count: most });
  if (least <= 1) return interpolate(gettext("Pick up to %(count)s."), { count: most });
  return interpolate(gettext("Pick from %(least)s to %(most)s."), { least, most });
}

function MultipleChoice({ choice, isOpen, onPick }: QuestionProps) {
  const name = useId();
  const [picks, setPicks] = useState<number[]>(choice.answer?.picks ?? []);
  const [isOther, setIsOther] = useState(!!choice.answer?.other);
  const [text, setText] = useState(choice.answer?.other ?? "");
  const { min_picks: least, max_picks: most } = choice;
  const isSingle = most === 1;
  const count = picks.length + (isOther ? 1 : 0);
  const isFull = !isSingle && count >= most;
  const other = isOther ? text.trim() : "";
  const isComplete = count >= least && count <= most && (!isOther || other !== "");

  const pick = (number: number, checked: boolean) => {
    if (isSingle) {
      setPicks([number]);
      setIsOther(false);
      return;
    }
    const rest = picks.filter((picked) => picked !== number);
    setPicks(checked ? [...rest, number].sort((a, b) => a - b) : rest);
  };
  const pickOther = (checked: boolean) => {
    if (isSingle) setPicks([]);
    setIsOther(checked);
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isOpen && isComplete) onPick(picks, other);
  };
  const type = isSingle ? "radio" : "checkbox";

  return (
    <form onSubmit={handleSubmit} className="smarter-chat-multiple-choice">
      <fieldset disabled={!isOpen}>
        <legend className="smarter-chat-choice-hint">{picksHint(least, most)}</legend>
        {choice.options.map(({ title }, index) => {
          const number = index + 1;
          const isPicked = picks.includes(number);
          return (
            <label key={number} className={isPicked ? "smarter-chat-choice-picked" : ""}>
              <input
                type={type}
                name={name}
                checked={isPicked}
                disabled={isFull && !isPicked}
                onChange={(event) => pick(number, event.target.checked)}
              />
              <span dir="auto">{title}</span>
            </label>
          );
        })}
        {choice.allow_other && (
          <label className={isOther ? "smarter-chat-choice-picked" : ""}>
            <input
              type={type}
              name={name}
              checked={isOther}
              disabled={isFull && !isOther}
              onChange={(event) => pickOther(event.target.checked)}
            />
            {/* Translators: the option with which a person writes an answer of their own. */}
            <span>{gettext("Other")}</span>
            {isOther && (
              <input
                type="text"
                dir="auto"
                maxLength={2000}
                value={text}
                aria-label={gettext("Your own answer")}
                onChange={(event) => setText(event.target.value)}
              />
            )}
          </label>
        )}
      </fieldset>
      {isOpen && (
        <div className="smarter-chat-choice-actions">
          <button type="submit" disabled={!isComplete}>
            {/* Translators: the button that sends the person's answer to a question. */}
            {gettext("Answer")}
          </button>
        </div>
      )}
    </form>
  );
}

/** A rating: a row of numbers, from 1 to the scale, which are its options' titles. */
function Rating({ choice, isOpen, onPick }: QuestionProps) {
  const picked = choice.answer?.picks[0];
  const scale = choice.options.length;
  return (
    <div className="smarter-chat-rating">
      {choice.options.map(({ title }, index) => {
        const number = index + 1;
        const isPicked = number === picked;
        // Translators: the button that rates something, e.g. "3 of 5".
        const label = interpolate(gettext("%(number)s of %(scale)s"), { number: title, scale });
        return (
          <button
            key={number}
            type="button"
            aria-label={label}
            aria-pressed={isPicked}
            className={isPicked ? "smarter-chat-choice-picked" : ""}
            disabled={!isOpen}
            onClick={() => onPick([number])}
          >
            {title}
          </button>
        );
      })}
    </div>
  );
}

/** A text: the person answers in the chat's message box, and their answer is their message. */
function Text({ isOpen }: QuestionProps) {
  if (isOpen) return <p className="smarter-chat-choice-hint">{gettext("Write your answer in the message box.")}</p>;
  return null;
}

/** A content, which asks nothing: the person continues when they have read it. */
function Content({ isOpen, onPick }: QuestionProps) {
  if (!isOpen) return null;
  return (
    <div className="smarter-chat-choice-actions">
      <button type="button" onClick={() => onPick([])}>
        {/* Translators: the button that goes on to the next step of a survey or a quiz, after reading this one. */}
        {gettext("Continue")}
      </button>
    </div>
  );
}

/** The inputs of a question, by its kind. */
function Question(props: QuestionProps & { feedback?: FeedbackSettings | null }) {
  switch (props.choice.kind) {
    case "pair":
      return <Pair {...props} />;
    case "rating":
      return <Rating {...props} />;
    case "text":
      return <Text {...props} />;
    case "content":
      return <Content {...props} />;
    case "check":
      return <Check {...props} />;
    default:
      if (isOrder(props.choice)) return <Order {...props} />;
      return <MultipleChoice {...props} />;
  }
}

function ContentChoice({ choice, onAnswer, feedback, disabled = false, hideQuestion = false }: ContentChoiceProps) {
  const isOpen = choice.status === "waiting" && !disabled;
  const questionId = useId();
  const onPick = (picks: number[], other = "") =>
    onAnswer({ smarter_message_id: choice.smarter_message_id, picks, other });
  const onNoOpinion = () =>
    onAnswer({ smarter_message_id: choice.smarter_message_id, picks: [], other: "", no_opinion: true });
  // a question that its message says is still the group's name, for a screen reader.
  const name = hideQuestion ? { "aria-label": choice.question } : { "aria-labelledby": questionId };
  return (
    <div role="group" {...name} className="smarter-chat-choice">
      {!hideQuestion && (
        <p id={questionId} className="smarter-chat-choice-question" dir="auto">
          {choice.question}
        </p>
      )}
      <Question choice={choice} isOpen={isOpen} onPick={onPick} onNoOpinion={onNoOpinion} feedback={feedback} />
      {choice.status === "skipped" && (
        <p className="smarter-chat-choice-hint">{gettext("You didn't answer this question.")}</p>
      )}
    </div>
  );
}

export default ContentChoice;
