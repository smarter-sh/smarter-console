/**
 * PromptPathDiagram React Component
 *
 * What happens to a prompt that is sent to an LLMClient, or through a Proxy: the guardrails that check the message, in
 * the order in which they run, the model, and the guardrails that check its reply on the way back. Each says what it
 * does, and whether it stops anything. Below it, the user can try a text, to see what each of them does to it
 * (see TryText).
 *
 * Props:
 * - sessionContext (SessionContext): The session, for the requests.
 * - recordLocator (string): The LLMClient or Proxy, e.g. llmclient-rMTAwMDAyMgx.
 * - isShown (boolean): Whether the diagram is on the screen. A tab that stays mounted while another is open passes
 *   false, so that the diagram is asked for again, with what was changed meanwhile, when the tab opens again.
 *
 * Usage:
 * <PromptPathDiagram sessionContext={sessionContext} recordLocator="proxy-rc2x" />
 */
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { gettext, interpolate, ngettext } from "../../lib/i18n";
import { useSmarterQueryClient } from "../../lib/query";
import type { SessionContext } from "../../lib/Types";
import { diagramQueryKey, fetchPromptPath } from "./api";
import type { PromptCheck, PromptModel, PromptPath, TriedCheck, TryResult } from "./contract.gen";
import { Diagram, DiagramBanner, DiagramData, type DiagramTone } from "./Diagram";
import { TryText } from "./TryText";

type Stage = TryResult["stage"];
type Outcome = TriedCheck["outcome"];

/** A text that was tried on a path: another path, e.g. after a guardrail changed, has no result yet. */
interface Tried {
  path: PromptPath;
  result: TryResult;
}

/** What a guardrail does when it finds what it looks for. */
function effectText(check: PromptCheck, stage: Stage): string {
  switch (check.action) {
    case "block":
      return stage === "input" ? gettext("Stops the message") : gettext("Stops the reply");
    case "redact":
      return gettext("Hides what it finds, and lets the rest through");
    case "transform":
      return gettext("Rewrites the text, and lets it through");
    case "flag":
      return gettext("Lets it through, flagged for review");
    case "escalate":
      return gettext("Lets it through, and asks a person to review it");
    case "log":
      return gettext("Lets it through, and records it");
    case null:
      return gettext("You can't see what it does");
  }
}

/** What a guardrail in monitor mode would do, were it enforced. */
function monitoredText(check: PromptCheck): string {
  switch (check.action) {
    case "block":
      return gettext("It would stop it if it were enforced.");
    case "redact":
      return gettext("It would hide what it finds if it were enforced.");
    case "transform":
      return gettext("It would rewrite the text if it were enforced.");
    default:
      return gettext("It would act if it were enforced.");
  }
}

function checkTone(check: PromptCheck): DiagramTone {
  if (check.action === null) return "off";
  if (check.isMonitor) return "warn";
  return check.action === "block" ? "bad" : "good";
}

const OUTCOME_TONES: Record<Outcome, DiagramTone> = {
  passed: "good",
  logged: "good",
  flagged: "warn",
  redacted: "warn",
  transformed: "warn",
  escalated: "warn",
  monitored: "warn",
  failed: "warn",
  blocked: "bad",
  failed_blocked: "bad",
};

/** What a guardrail did to the text that was tried. */
function outcomeText(outcome: Outcome): string {
  switch (outcome) {
    case "passed":
      return gettext("Found nothing");
    case "logged":
      return gettext("Recorded it");
    case "flagged":
      return gettext("Flagged it");
    case "redacted":
      return gettext("Hid what it found");
    case "transformed":
      return gettext("Rewrote it");
    case "escalated":
      return gettext("Asked for a review");
    case "monitored":
      return gettext("Only recorded it");
    case "blocked":
      return gettext("Stopped it");
    case "failed":
      return gettext("The check failed, and let it through");
    case "failed_blocked":
      return gettext("The check failed, and stopped it");
  }
}

/** One step of the path: a card, whose arrow to the next one fades when a text that was tried didn't get that far. */
function Step({ tone, isReached = true, children }: { tone: DiagramTone; isReached?: boolean; children: ReactNode }) {
  return (
    <li className="smarter-prompt-path-step" data-reached={isReached}>
      <div className="smarter-diagram-card" data-tone={tone}>
        {children}
      </div>
    </li>
  );
}

/** Whoever sends the message, and gets the reply. */
function Person({ kind, stage }: { kind: PromptPath["kind"]; stage: Stage }) {
  const isInput = stage === "input";
  const title =
    kind === "Proxy"
      ? isInput
        ? gettext("An app sends a request")
        : gettext("The app gets the reply")
      : isInput
        ? gettext("Someone writes a message")
        : gettext("They read the reply");
  return (
    <>
      <i className={`ki-outline ki-${isInput ? "message-edit" : "message-text-2"} fs-2`} aria-hidden="true" />
      <div className="fs-6 fw-semibold mt-1">{title}</div>
    </>
  );
}

/** A stage's outcome on a guardrail's card: what it did to the text that was tried, or that the text didn't reach it. */
function Outcome({ tried }: { tried: TriedCheck | undefined }) {
  return (
    <div className="smarter-diagram-outcome fs-8 fw-bold" data-tone={tried ? OUTCOME_TONES[tried.outcome] : "off"}>
      {tried ? outcomeText(tried.outcome) : gettext("Not reached")}
    </div>
  );
}

function Check({ check, stage }: { check: PromptCheck; stage: Stage }) {
  const name = check.name ?? gettext("A guardrail that you can't see");
  return (
    <>
      <div className="d-flex align-items-center gap-2 fs-8 smarter-diagram-muted">
        <i className="ki-outline ki-shield-tick fs-5" aria-hidden="true" />
        {gettext("Guardrail")}
        {check.priority !== null && (
          <span title={gettext("The guardrail with the lowest priority runs first.")}>
            {interpolate(gettext("priority %(priority)s"), { priority: check.priority })}
          </span>
        )}
      </div>
      <div className="fs-6 fw-semibold text-break" title={check.description || undefined}>
        {check.url ? (
          <a href={check.url} target="_blank" rel="noopener noreferrer" className="smarter-diagram-link">
            {name}
          </a>
        ) : (
          name
        )}
      </div>
      <div className="smarter-diagram-effect fs-7 fw-semibold">
        {check.isMonitor ? gettext("Only records what it finds") : effectText(check, stage)}
      </div>
      {check.isMonitor && <div className="fs-8 smarter-diagram-muted">{monitoredText(check)}</div>}
      {check.message && (
        <div className="fs-8 smarter-diagram-muted text-break">
          {interpolate(gettext("They see: “%(message)s”"), { message: check.message })}
        </div>
      )}
      <ul className="smarter-diagram-notes fs-8 smarter-diagram-muted">
        {check.blocksOnFailure && <li>{gettext("Stops it too if the check itself fails")}</li>}
        {check.callsModel && <li>{gettext("Asks an AI model, which costs a little each time")}</li>}
        {check.isBoth && (
          <li>{stage === "input" ? gettext("Checks the reply too") : gettext("Checks the message too")}</li>
        )}
      </ul>
    </>
  );
}

function Model({ model, kind }: { model: PromptModel; kind: PromptPath["kind"] }) {
  const name =
    model.model ?? (kind === "Proxy" ? gettext("The model that the app names") : gettext("The Provider's model"));
  return (
    <>
      <i className="ki-outline ki-artificial-intelligence fs-2x" aria-hidden="true" />
      <div className="fs-5 fw-bold mt-1 text-break">{name}</div>
      <div className="fs-7 smarter-diagram-muted text-break">
        {model.provider ?? gettext("A Provider that you can't see")}
      </div>
      {(model.tools.length > 0 || model.hiddenTools > 0) && (
        <div className="mt-3 fs-8">
          <div className="smarter-diagram-muted mb-1">{gettext("It can use")}</div>
          <ul className="smarter-diagram-chips">
            {model.tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
            {model.hiddenTools > 0 && (
              <li>{interpolate(gettext("%(count)s that you can't see"), { count: model.hiddenTools })}</li>
            )}
          </ul>
        </div>
      )}
    </>
  );
}

/** The sentence that the diagram comes down to: what to look at first, if anything. */
function Verdict({ path }: { path: PromptPath }) {
  if (!path.isOn) {
    return (
      <DiagramBanner tone="bad">
        {gettext("This Proxy is turned off, so it refuses every request before any of this happens.")}
      </DiagramBanner>
    );
  }
  const checks = [...path.input, ...path.output];
  const unenforced = checks.find((check) => check.isMonitor && check.action === "block");
  if (unenforced) {
    return (
      <DiagramBanner tone="warn">
        {interpolate(
          gettext(
            "%(name)s is set to stop what it finds, but it is in monitor mode, so it only records it. It stops nothing until its mode is enforce.",
          ),
          { name: unenforced.name },
        )}
      </DiagramBanner>
    );
  }
  if (checks.length === 0) {
    return (
      <DiagramBanner tone="warn">
        {gettext("Nothing checks the message or the reply. Add a Guardrail to its manifest to check them.")}
      </DiagramBanner>
    );
  }
  const stops = checks.filter((check) => check.action === "block" || check.blocksOnFailure).length;
  return (
    <DiagramBanner tone="good">
      {stops === 0
        ? gettext("Every message and every reply gets through. The guardrails change or record some on the way.")
        : interpolate(
            ngettext(
              "%(count)s check on this path can stop a message or a reply.",
              "%(count)s checks on this path can stop a message or a reply.",
              stops,
            ),
            { count: stops },
          )}
    </DiagramBanner>
  );
}

function Path({ path, tried }: { path: PromptPath; tried: TryResult | null }) {
  // a message that is stopped never becomes a reply, so nothing checks one: the sender reads the guardrail's message.
  const isUnanswered = tried?.stage === "input" && tried.isBlocked;
  const steps = (stage: Stage) =>
    path[stage].map((check, index) => {
      const isTried = tried?.stage === stage;
      const result = isTried ? tried.checks[index] : undefined;
      const isReached = isTried ? result !== undefined : !isUnanswered;
      return (
        <Step key={index} tone={checkTone(check)} isReached={isReached}>
          <Check check={check} stage={stage} />
          {isTried && <Outcome tried={result} />}
        </Step>
      );
    });
  const count = Math.max(path.input.length, path.output.length);
  return (
    <div className="smarter-prompt-path" data-checks={Math.min(count, 5)}>
      <ol className="smarter-prompt-path-message" aria-label={gettext("The message's way to the model")}>
        <Step tone="off">
          <Person kind={path.kind} stage="input" />
        </Step>
        {steps("input")}
      </ol>
      <div className="smarter-prompt-path-model smarter-diagram-card" data-tone="model" data-reached={!isUnanswered}>
        <Model model={path.model} kind={path.kind} />
      </div>
      <ol className="smarter-prompt-path-reply" aria-label={gettext("The reply's way back")}>
        {steps("output")}
        <Step tone="off">
          <Person kind={path.kind} stage="output" />
        </Step>
      </ol>
    </div>
  );
}

export interface PromptPathDiagramProps {
  sessionContext: SessionContext;
  recordLocator: string;
  isShown?: boolean;
}

export function PromptPathDiagram({ sessionContext, recordLocator, isShown = true }: PromptPathDiagramProps) {
  const client = useSmarterQueryClient();
  const [tried, setTried] = useState<Tried | null>(null);
  const { data, error } = useQuery(
    {
      queryKey: diagramQueryKey(recordLocator, "prompt-path"),
      queryFn: ({ signal }) => fetchPromptPath(sessionContext, recordLocator, signal),
      enabled: isShown,
    },
    client,
  );
  return (
    <Diagram
      title={gettext("What happens to a prompt")}
      intro={gettext("Every message goes through these steps, in this order, and so does every reply on its way back.")}
    >
      <DiagramData data={data} error={error}>
        {(path) => {
          // an unchanged answer is the same object, so that the result stays until something changes.
          const result = tried?.path === path ? tried.result : null;
          return (
            <>
              <Verdict path={path} />
              <Path path={path} tried={result} />
              {path.off.length > 0 && (
                <p className="smarter-diagram-muted fs-7 mt-4 mb-0">
                  {interpolate(gettext("Turned off, so they check nothing: %(names)s."), {
                    names: path.off.join(", "),
                  })}
                </p>
              )}
              {(path.input.length > 0 || path.output.length > 0) && (
                <TryText
                  sessionContext={sessionContext}
                  recordLocator={recordLocator}
                  path={path}
                  result={result}
                  onResult={(next) => setTried(next && { path, result: next })}
                />
              )}
            </>
          );
        }}
      </DiagramData>
    </Diagram>
  );
}
