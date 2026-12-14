/**
 * BudgetChecksDiagram React Component
 *
 * The budgets that a prompt must respect, and which of them stops it first: those of the Provider, of the LLMClient or
 * Proxy, of who pays, and of their account. Each shows how much of it is used, and whether it stops prompts or only
 * warns. The api works out which one runs out first, from what was spent so far.
 *
 * The user who prompts an LLMClient in the workbench pays for it, and its owner does once it is deployed, so the
 * diagram has a switch between the two when they aren't the same.
 *
 * Props: as PromptPathDiagram's.
 *
 * Usage:
 * <BudgetChecksDiagram sessionContext={sessionContext} recordLocator="llmclient-rMTAwMDAyMgx" />
 */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { formatFromNow } from "../../lib/formatDateTime";
import { gettext, interpolate } from "../../lib/i18n";
import { useSmarterQueryClient } from "../../lib/query";
import type { SessionContext } from "../../lib/Types";
import { formatBudgetAmount, formatPeriod } from "../ApiKeyManager/format";
import { diagramQueryKey, fetchBudgetChecks, type Payer } from "./api";
import type { BudgetCheck, BudgetChecks, BudgetGauge } from "./contract.gen";
import { Diagram, DiagramBanner, DiagramData, type DiagramTone } from "./Diagram";

/** What a resource is to the prompt. The kinds are product terms, which aren't translated. */
function roleText(role: BudgetCheck["role"]): string {
  switch (role) {
    case "provider":
      return "Provider";
    case "llmclient":
      return "LLMClient";
    case "proxy":
      return "Proxy";
    case "user":
      return gettext("Who pays");
    case "account":
      return gettext("Their account");
    case "api_key":
      return gettext("API key");
    case "tool":
      return gettext("Tool");
  }
}

/** A resource, as a sentence names it, e.g. "Provider openai", or only its name if it is a person or an account. */
function checkName(check: BudgetCheck): string {
  switch (check.role) {
    case "user":
      return check.name ?? gettext("the person who pays");
    case "account":
      return check.name ?? gettext("an account that you can't see");
    default:
      return check.name ? `${roleText(check.role)} ${check.name}` : roleText(check.role);
  }
}

function isUsedUp(gauge: BudgetGauge): boolean {
  return gauge.percent >= 100;
}

function gaugeTone(gauge: BudgetGauge): DiagramTone {
  if (isUsedUp(gauge)) return gauge.isWarnOnly ? "warn" : "bad";
  return gauge.warningPercent > 0 && gauge.percent >= gauge.warningPercent ? "warn" : "good";
}

/** What happens when the limit is reached, and when. */
function gaugeStatus(gauge: BudgetGauge): string {
  if (gauge.isWarnOnly) return gettext("Only warns, and never stops anything");
  if (isUsedUp(gauge)) {
    return gauge.renewsAt
      ? interpolate(gettext("Used up. It renews %(when)s."), { when: formatFromNow(gauge.renewsAt) })
      : gettext("Used up, until someone raises the limit");
  }
  if (gauge.stopsAt) {
    return interpolate(gettext("At this pace, used up %(when)s"), { when: formatFromNow(gauge.stopsAt) });
  }
  return gauge.renewsAt
    ? interpolate(gettext("Stops prompts when it is used up. It renews %(when)s."), {
        when: formatFromNow(gauge.renewsAt),
      })
    : gettext("Stops prompts when it is used up");
}

function Gauge({ gauge, isFirst }: { gauge: BudgetGauge; isFirst: boolean }) {
  const amounts = interpolate(gettext("%(actual)s of %(limit)s"), {
    actual: formatBudgetAmount(gauge, gauge.actual),
    limit: formatBudgetAmount(gauge, gauge.limit),
  });
  const period = gauge.period ? formatPeriod(gauge.period) : gettext("in total");
  return (
    <div className="smarter-budget-gauge" data-tone={gaugeTone(gauge)} data-first={isFirst}>
      <div className="d-flex flex-wrap justify-content-between gap-2 fs-7">
        <span className="fw-semibold text-break">{gauge.budget}</span>
        <span className="smarter-diagram-muted">
          {amounts} {period}
        </span>
      </div>
      <div
        className="smarter-budget-bar"
        role="meter"
        aria-label={gauge.budget}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(gauge.percent, 100)}
        aria-valuetext={`${gauge.percent}%`}
      >
        <span className="smarter-budget-used" style={{ width: `${Math.min(gauge.percent, 100)}%` }} />
        {gauge.warningPercent > 0 && gauge.warningPercent < 100 && (
          <span
            className="smarter-budget-warning"
            style={{ left: `${gauge.warningPercent}%` }}
            title={interpolate(gettext("A warning is sent at %(percent)s"), { percent: `${gauge.warningPercent}%` })}
          />
        )}
      </div>
      <div className="d-flex flex-wrap justify-content-between gap-2 fs-8">
        <span className="smarter-diagram-effect fw-semibold">{gaugeStatus(gauge)}</span>
        <span className="smarter-diagram-muted">
          {interpolate(gettext("%(percent)s used"), { percent: `${gauge.percent}%` })}
        </span>
      </div>
    </div>
  );
}

/** What stands in place of the gauges of a resource that has none to show. */
function noGauges(check: BudgetCheck): string {
  if (check.role === "api_key") return gettext("Each API key can have a budget of its own");
  if (check.isHidden) return gettext("You can't see whether it has a budget");
  return gettext("No budget");
}

/** The gauge of a check, or null, that stops prompts first: undefined if it isn't this check that does. */
type FirstGauge = number | null | undefined;

function Check({ check, first }: { check: BudgetCheck; first?: FirstGauge }) {
  const isStopped = check.stoppedMessage !== null;
  const isFirst = first !== undefined;
  const tone: DiagramTone = isStopped ? "bad" : isFirst ? "warn" : check.gauges.length > 0 ? "good" : "off";
  return (
    <div className="smarter-diagram-card smarter-budget-check" data-tone={tone}>
      <div className="smarter-budget-resource">
        <div className="fs-8 smarter-diagram-muted">{roleText(check.role)}</div>
        {check.name && <div className="fs-6 fw-semibold text-break">{check.name}</div>}
        {isStopped ? (
          <div className="smarter-diagram-effect fs-8 fw-bold">{gettext("Stops prompts now")}</div>
        ) : (
          isFirst && <div className="smarter-diagram-effect fs-8 fw-bold">{gettext("Runs out first")}</div>
        )}
      </div>
      <div className="smarter-budget-gauges">
        {check.gauges.map((gauge, index) => (
          <Gauge key={index} gauge={gauge} isFirst={first === index} />
        ))}
        {check.gauges.length === 0 && <div className="fs-7 smarter-diagram-muted">{noGauges(check)}</div>}
      </div>
    </div>
  );
}

/** The sentence that the diagram comes down to: what stops prompts, or will first. */
function Verdict({ budgets }: { budgets: BudgetChecks }) {
  const { first, checks, isStopped } = budgets;
  const check = first && checks[first.check];
  const gauge = check && first.gauge !== null ? check.gauges[first.gauge] : null;
  if (isStopped && check) {
    return (
      <DiagramBanner tone="bad">
        <div className="fw-semibold">
          {interpolate(gettext("No prompt gets through now: a budget of %(resource)s is used up."), {
            resource: checkName(check),
          })}
        </div>
        <div className="smarter-diagram-muted">
          {interpolate(gettext("They see: “%(message)s”"), { message: check.stoppedMessage })}
        </div>
      </DiagramBanner>
    );
  }
  if (check && gauge?.stopsAt) {
    return (
      <DiagramBanner tone="warn">
        {interpolate(
          gettext(
            "Prompts get through now. At this pace, %(budget)s, of %(resource)s, is used up first, %(when)s, and stops them.",
          ),
          { budget: gauge.budget, resource: checkName(check), when: formatFromNow(gauge.stopsAt) },
        )}
      </DiagramBanner>
    );
  }
  const hasHidden = checks.some(({ isHidden }) => isHidden);
  const canStop = checks.some(({ gauges }) => gauges.some(({ isWarnOnly }) => !isWarnOnly));
  if (canStop) {
    return (
      <DiagramBanner tone="good">
        {hasHidden
          ? gettext(
              "Prompts get through now. At this pace, none of the budgets that you can see runs out before it renews.",
            )
          : gettext("Prompts get through now. At this pace, none of these budgets runs out before it renews.")}
      </DiagramBanner>
    );
  }
  return (
    <DiagramBanner tone="warn">
      {hasHidden
        ? gettext("Prompts get through now. None of the budgets that you can see stops them.")
        : gettext("Nothing limits what these prompts cost: no budget here stops them.")}
    </DiagramBanner>
  );
}

/** Whose prompts the diagram is of. */
function PayerChoice({ payer, onChange }: { payer: Payer; onChange: (payer: Payer) => void }) {
  const name = useId();
  const labels: Record<Payer, string> = {
    you: gettext("Your prompts in the workbench"),
    owner: gettext("Everyone's, once it is deployed"),
  };
  return (
    <div className="smarter-diagram-choice fs-8 mb-4" role="radiogroup" aria-label={gettext("Whose prompts")}>
      {(["you", "owner"] as const).map((option) => (
        <label key={option}>
          <input type="radio" name={name} checked={payer === option} onChange={() => onChange(option)} />
          {labels[option]}
        </label>
      ))}
    </div>
  );
}

function Checks({ budgets }: { budgets: BudgetChecks }) {
  const { first, checks, tools } = budgets;
  return (
    <>
      <Verdict budgets={budgets} />
      <div className="smarter-budget-checks">
        <div className="smarter-diagram-card smarter-budget-prompt" data-tone="model">
          <i className="ki-outline ki-message-text-2 fs-2x" aria-hidden="true" />
          <div className="fs-5 fw-bold mt-1">{gettext("One prompt")}</div>
          <div className="fs-8 smarter-diagram-muted">{gettext("must fit in all of them")}</div>
        </div>
        <ol aria-label={gettext("The budgets that a prompt must fit in")}>
          {checks.map((check, index) => (
            <li key={check.role}>
              <Check check={check} first={first?.check === index ? first.gauge : undefined} />
            </li>
          ))}
        </ol>
      </div>
      {tools.length > 0 && (
        <div className="mt-6">
          <div className="fs-6 fw-bold">{gettext("Tools with a budget of their own")}</div>
          <p className="fs-7 smarter-diagram-muted mb-3">
            {gettext("When one is used up, the LLMClient still answers, but without that tool.")}
          </p>
          <ul className="smarter-diagram-stack" aria-label={gettext("Tools with a budget of their own")}>
            {tools.map((tool, index) => (
              <li key={index}>
                <Check check={tool} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

export interface BudgetChecksDiagramProps {
  sessionContext: SessionContext;
  recordLocator: string;
  isShown?: boolean;
}

export function BudgetChecksDiagram({ sessionContext, recordLocator, isShown = true }: BudgetChecksDiagramProps) {
  const client = useSmarterQueryClient();
  const [payer, setPayer] = useState<Payer>("you");
  const { data, error } = useQuery(
    {
      queryKey: [...diagramQueryKey(recordLocator, "budgets"), payer],
      queryFn: ({ signal }) => fetchBudgetChecks(sessionContext, recordLocator, payer, signal),
      enabled: isShown,
      // the other payer's budgets take the place of these when they come.
      placeholderData: keepPreviousData,
    },
    client,
  );
  return (
    <Diagram
      title={gettext("Which budget stops a prompt first")}
      intro={gettext("A prompt must fit in every one of these budgets. The first one that is used up stops it.")}
    >
      <DiagramData data={data} error={error}>
        {(budgets) => (
          <>
            {budgets.hasOtherPayer && <PayerChoice payer={payer} onChange={setPayer} />}
            <Checks budgets={budgets} />
          </>
        )}
      </DiagramData>
    </Diagram>
  );
}
