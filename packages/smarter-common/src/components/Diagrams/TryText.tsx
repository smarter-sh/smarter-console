/**
 * The form under the diagram of what happens to a prompt, with which the user tries a text: the guardrails run on it,
 * as they would on a message or a reply, and the diagram shows what each of them did. Nothing is sent to the
 * LLMClient's model, and nothing is recorded. A guardrail that asks a model of its own still does, which is charged as
 * ever.
 */
import { useId, useState, type FormEvent } from "react";

import { gettext, interpolate } from "../../lib/i18n";
import type { SessionContext } from "../../lib/Types";
import { tryText } from "./api";
import type { PromptPath, TryResult } from "./contract.gen";

type Stage = TryResult["stage"];

/** The most characters that the api accepts: smarter.apps.backoffice.dashboard.diagrams.contract.MAX_TRIED_TEXT. */
const MAX_TEXT = 4000;

export interface TryTextProps {
  sessionContext: SessionContext;
  recordLocator: string;
  path: PromptPath;
  /** What the guardrails did to the last text, or null. */
  result: TryResult | null;
  /** Called with what the guardrails did, or null when a new try starts. */
  onResult: (result: TryResult | null) => void;
}

/** What became of the text, before what is left of it. */
function resultHeading({ stage, isBlocked, checks }: TryResult): string {
  const isInput = stage === "input";
  if (!isBlocked) return isInput ? gettext("The model gets:") : gettext("The reader gets:");
  // the last one that ran is the one that stopped it.
  const name = checks.at(-1)?.name;
  if (!name) {
    return isInput
      ? gettext("The message is stopped. The sender sees:")
      : gettext("The reply is stopped. The reader sees this instead:");
  }
  return interpolate(
    isInput
      ? gettext("%(name)s stops the message. The sender sees:")
      : gettext("%(name)s stops the reply. The reader sees this instead:"),
    { name },
  );
}

/** What is left of the text: what the model, or the reader, gets. */
function Result({ result }: { result: TryResult }) {
  const reasons = result.checks.filter((check) => check.reason);
  return (
    <div className="mt-4" role="status">
      <div className="fs-7 fw-semibold mb-1">{resultHeading(result)}</div>
      <div className="smarter-diagram-result fs-7" data-tone={result.isBlocked ? "bad" : "good"}>
        {result.text}
      </div>
      {reasons.map((check, index) => (
        <div key={index} className="fs-8 smarter-diagram-muted mt-2">
          {interpolate(gettext("%(name)s says: %(reason)s"), { name: check.name, reason: check.reason })}
        </div>
      ))}
    </div>
  );
}

export function TryText({ sessionContext, recordLocator, path, result, onResult }: TryTextProps) {
  const id = useId();
  const stages = (["input", "output"] as const).filter((stage) => path[stage].length > 0);
  const [chosen, setChosen] = useState<Stage>("input");
  // a stage without guardrails can't be chosen, e.g. after the last one was removed.
  const stage = stages.includes(chosen) ? chosen : stages[0];
  const [text, setText] = useState("");
  const [isTrying, setIsTrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsTrying(true);
    setError(null);
    onResult(null);
    try {
      onResult(await tryText(sessionContext, recordLocator, { stage, text }));
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setIsTrying(false);
    }
  };

  const labels: Record<Stage, string> = { input: gettext("A message"), output: gettext("A reply") };
  const callsModel = path[stage].some((check) => check.callsModel);
  return (
    <form className="smarter-diagram-try" onSubmit={onSubmit}>
      <div className="d-flex flex-wrap align-items-center gap-4 mb-2">
        <label htmlFor={`${id}-text`} className="fs-6 fw-bold">
          {gettext("Try it with your own text")}
        </label>
        {stages.length > 1 && (
          <div className="smarter-diagram-choice fs-8" role="radiogroup" aria-label={gettext("What the text is")}>
            {stages.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name={`${id}-stage`}
                  checked={stage === option}
                  onChange={() => {
                    setChosen(option);
                    onResult(null);
                  }}
                />
                {labels[option]}
              </label>
            ))}
          </div>
        )}
      </div>
      <textarea
        id={`${id}-text`}
        className="smarter-diagram-textarea fs-7"
        rows={3}
        maxLength={MAX_TEXT}
        value={text}
        aria-describedby={`${id}-note`}
        placeholder={
          stage === "input"
            ? gettext("e.g. My card number is 4111 1111 1111 1111. Can you check my order?")
            : gettext("e.g. what the model might answer")
        }
        onChange={(event) => setText(event.target.value)}
      />
      <div className="d-flex flex-wrap align-items-center gap-4 mt-2">
        <button type="submit" className="btn btn-sm btn-primary" disabled={isTrying || !text.trim()}>
          {isTrying ? gettext("Trying...") : gettext("Try it")}
        </button>
        <span id={`${id}-note`} className="smarter-diagram-muted fs-8">
          {callsModel
            ? gettext(
                "Only the guardrails see the text, and nothing is saved. Those that ask an AI model cost a little, as they do for any prompt.",
              )
            : gettext("Only the guardrails see the text. It isn't sent to a model, and nothing is saved.")}
        </span>
      </div>
      {error && (
        <div className="smarter-diagram-error fs-7 mt-3" role="alert">
          {error}
        </div>
      )}
      {result && <Result result={result} />}
    </form>
  );
}
