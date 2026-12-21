/**
 * A check: a step of an Interview whose mode is checklist. Its options are, in this order, pass, fail and doesn't
 * apply, as the platform names them, and the person picks one of them. A note says what the person found. It is
 * optional, except after a failure, which must say what is wrong.
 *
 * The answer picks the result's number, and the note is its other, e.g. { picks: [2], other: "The door is blocked." }.
 */
import { useId, useState, type FormEvent } from "react";

import { gettext } from "@/lib/i18n";
import type { ContentChoice as ContentChoiceType } from "@/types";

/** The number of the result that needs a note: fail, the second option. */
const FAIL = 2;

interface CheckProps {
  choice: ContentChoiceType;
  isOpen: boolean;
  onPick: (picks: number[], other?: string) => void;
}

function Check({ choice, isOpen, onPick }: CheckProps) {
  const name = useId();
  const noteId = useId();
  const [picked, setPicked] = useState<number | undefined>(choice.answer?.picks[0]);
  const [note, setNote] = useState(choice.answer?.other ?? "");
  const text = note.trim();
  const needsNote = picked === FAIL && text === "";
  const isComplete = picked !== undefined && !needsNote;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isOpen && isComplete) onPick([picked], text);
  };

  return (
    <form onSubmit={handleSubmit} className="smarter-chat-check">
      <fieldset disabled={!isOpen}>
        <legend className="smarter-chat-choice-hint">{gettext("Pick one.")}</legend>
        <div className="smarter-chat-check-results">
          {choice.options.map(({ title }, index) => {
            const number = index + 1;
            const isPicked = number === picked;
            return (
              <label key={number} className={isPicked ? "smarter-chat-choice-picked" : ""}>
                <input type="radio" name={name} checked={isPicked} onChange={() => setPicked(number)} />
                <span dir="auto">{title}</span>
              </label>
            );
          })}
        </div>
        {(isOpen || text !== "") && (
          <div className="smarter-chat-check-note">
            <label htmlFor={noteId}>
              {/* Translators: the box in which a person notes what they found when they checked something. */}
              {gettext("Note")}
            </label>
            <textarea
              id={noteId}
              dir="auto"
              rows={2}
              maxLength={2000}
              value={note}
              required={picked === FAIL}
              aria-invalid={needsNote}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        )}
      </fieldset>
      {isOpen && needsNote && <p className="smarter-chat-choice-hint">{gettext("Please say what is wrong.")}</p>}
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

export default Check;
