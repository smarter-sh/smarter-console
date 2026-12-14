/**
 * ChangeReachDiagram React Component
 *
 * What a change to a resource reaches: the resources that use it, those that use them, and so on, from left to right,
 * until nothing uses them. A deployed LLMClient or an active Proxy is live: people use it now, and would notice. Only
 * the first few of each step are drawn, the live ones first.
 *
 * It stands above the list of a resource's dependents, so it is nothing when its request fails: the list is enough.
 *
 * Props:
 * - sessionContext (SessionContext): The session, for the request.
 * - recordLocator (string): The resource, e.g. secret-rMTAwMDAxMQx.
 * - onOpen: Shows the detail of a resource, from its card. Without it, the cards aren't buttons.
 *
 * Usage:
 * <ChangeReachDiagram sessionContext={sessionContext} recordLocator="secret-rMTAwMDAxMQx" onOpen={openResource} />
 */
import { useQuery } from "@tanstack/react-query";
import type { CSSProperties } from "react";

import { gettext, interpolate, ngettext } from "../../lib/i18n";
import { useSmarterQueryClient } from "../../lib/query";
import type { SessionContext } from "../../lib/Types";
import type { ResourceTreeNode } from "../ResourceTree/types";
import { diagramQueryKey, fetchChangeReach } from "./api";
import type { ChangeReach, ReachedResource, ReachLevel } from "./contract.gen";
import { Diagram, DiagramBanner, DiagramData } from "./Diagram";

/** As in styles.css. */
const CARD_HEIGHT = 76;
const CARD_GAP = 10;
const LINES_WIDTH = 56;

type OnOpen = (node: ResourceTreeNode) => void;

/** Where each card of a step is, by its record locator: its middle, from the top of the diagram. */
type Positions = ReadonlyMap<string, number>;

function columnHeight(cards: number): number {
  return cards * (CARD_HEIGHT + CARD_GAP) - CARD_GAP;
}

/** The cards of a step: its resources, and one for those that aren't drawn. */
function cardCount(level: ReachLevel): number {
  return level.resources.length + (level.more > 0 ? 1 : 0);
}

/** The middle of the card at an index of a column, which is in the middle of the diagram's height. */
function cardMiddle(index: number, cards: number, height: number): number {
  const top = (height - columnHeight(cards)) / 2;
  return top + index * (CARD_HEIGHT + CARD_GAP) + CARD_HEIGHT / 2;
}

function positionsOf(level: ReachLevel, height: number): Positions {
  const cards = cardCount(level);
  return new Map(
    level.resources.map(({ node }, index) => [node.recordLocator ?? "", cardMiddle(index, cards, height)]),
  );
}

/** The lines from what the resources of a step use, on their left, to them. */
function Lines({ level, before, height }: { level: ReachLevel; before: Positions; height: number }) {
  const after = positionsOf(level, height);
  const half = LINES_WIDTH / 2;
  return (
    <svg
      className="smarter-reach-lines"
      width={LINES_WIDTH}
      height={height}
      viewBox={`0 0 ${LINES_WIDTH} ${height}`}
      aria-hidden="true"
    >
      {level.resources.map(({ node, usedThrough, isLive }, index) => {
        const to = after.get(node.recordLocator ?? "") ?? 0;
        return (
          <g key={index} data-tone={isLive ? "good" : "off"}>
            {usedThrough.map((locator) => {
              // one that isn't drawn has no line.
              const from = before.get(locator);
              if (from === undefined) return null;
              return <path key={locator} d={`M0,${from} C${half},${from} ${half},${to} ${LINES_WIDTH - 8},${to}`} />;
            })}
            <polygon points={`${LINES_WIDTH - 10},${to - 5} ${LINES_WIDTH},${to} ${LINES_WIDTH - 10},${to + 5}`} />
          </g>
        );
      })}
    </svg>
  );
}

/** Whether people use a resource now, or null for what only other resources use. */
function liveText(kind: string, isLive: boolean | null): string | null {
  if (isLive === null) return null;
  // Translators: people can use this resource now.
  if (isLive) return gettext("Live");
  return kind === "Proxy" ? gettext("Turned off") : gettext("Not deployed");
}

function Card({ resource, onOpen }: { resource: ReachedResource; onOpen?: OnOpen }) {
  const { node, account, isOtherAccount, isLive } = resource;
  const name = node.name ?? gettext("One that you can't see");
  const live = liveText(node.kind, isLive);
  const opens = node.readable && !!node.detailUrl && !!onOpen;
  return (
    <li className="smarter-diagram-card smarter-reach-card" data-tone={isLive ? "good" : "off"}>
      <div className="d-flex justify-content-between gap-2 fs-8">
        {/* the kind is a product term, which isn't translated. */}
        <span className="smarter-diagram-muted text-truncate">{node.kind}</span>
        {live && <span className="smarter-diagram-effect fw-bold text-nowrap">{live}</span>}
      </div>
      {opens ? (
        <button
          type="button"
          className="smarter-diagram-link fs-6 fw-semibold text-truncate stretched-link"
          title={interpolate(gettext("Show the detail of %(name)s"), { name })}
          onClick={() => onOpen(node)}
        >
          {name}
        </button>
      ) : (
        <div className="fs-6 fw-semibold text-truncate" title={name}>
          {name}
        </div>
      )}
      {isOtherAccount && (
        <div className="smarter-diagram-effect fs-8 text-truncate" data-tone="warn">
          {account ? interpolate(gettext("In the account %(name)s"), { name: account }) : gettext("In another account")}
        </div>
      )}
    </li>
  );
}

function stepHeading(index: number): string {
  if (index === 0) return gettext("Uses it directly");
  if (index === 1) return gettext("One step further");
  return interpolate(gettext("%(count)s steps further"), { count: index });
}

function Verdict({ reach }: { reach: ChangeReach }) {
  const sentences = [
    interpolate(
      ngettext(
        "A change to %(name)s reaches %(count)s resource.",
        "A change to %(name)s reaches %(count)s resources.",
        reach.total,
      ),
      { name: reach.name, count: reach.total },
    ),
    reach.live > 0
      ? interpolate(
          ngettext(
            "%(count)s of them is live, so people would notice at once.",
            "%(count)s of them are live, so people would notice at once.",
            reach.live,
          ),
          { count: reach.live },
        )
      : gettext("None of them is live, so nobody would notice yet."),
  ];
  if (reach.accounts > 1) {
    sentences.push(
      interpolate(ngettext("They are in %(count)s account.", "They are in %(count)s accounts.", reach.accounts), {
        count: reach.accounts,
      }),
    );
  }
  if (reach.isPartial) sentences.push(gettext("There are more than these, which weren't counted."));
  return <DiagramBanner tone={reach.live > 0 ? "warn" : "good"}>{sentences.join(" ")}</DiagramBanner>;
}

interface ColumnsProps {
  reach: ChangeReach;
  recordLocator: string;
  onOpen?: OnOpen;
}

function Columns({ reach, recordLocator, onOpen }: ColumnsProps) {
  const { levels } = reach;
  const height = columnHeight(Math.max(1, ...levels.map(cardCount)));
  const root: Positions = new Map([[recordLocator, height / 2]]);
  const live = liveText(reach.kind, reach.isLive);
  return (
    <ol className="smarter-reach" style={{ "--reach-height": `${height}px` } as CSSProperties}>
      <li className="smarter-reach-step">
        <div className="smarter-reach-heading fs-7 fw-bold">{gettext("You change")}</div>
        <div className="smarter-reach-body">
          <ul className="smarter-reach-cards">
            <li className="smarter-diagram-card smarter-reach-card" data-tone="model">
              <div className="d-flex justify-content-between gap-2 fs-8">
                <span className="smarter-diagram-muted text-truncate">{reach.kind}</span>
                {live && <span className="text-nowrap fw-bold">{live}</span>}
              </div>
              <div className="fs-6 fw-semibold text-truncate" title={reach.name}>
                {reach.name}
              </div>
            </li>
          </ul>
        </div>
      </li>
      {levels.map((level, index) => (
        <li className="smarter-reach-step" key={index}>
          <div className="smarter-reach-heading smarter-reach-heading-used fs-7 fw-bold">{stepHeading(index)}</div>
          <div className="smarter-reach-body">
            <Lines level={level} before={index === 0 ? root : positionsOf(levels[index - 1], height)} height={height} />
            <ul className="smarter-reach-cards" aria-label={stepHeading(index)}>
              {level.resources.map((resource, card) => (
                <Card key={card} resource={resource} onOpen={onOpen} />
              ))}
              {level.more > 0 && (
                <li className="smarter-diagram-card smarter-reach-card smarter-reach-more" data-tone="off">
                  {interpolate(ngettext("%(count)s more", "%(count)s more", level.more), { count: level.more })}
                </li>
              )}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  );
}

export interface ChangeReachDiagramProps {
  sessionContext: SessionContext;
  recordLocator: string;
  onOpen?: OnOpen;
}

export function ChangeReachDiagram({ sessionContext, recordLocator, onOpen }: ChangeReachDiagramProps) {
  const client = useSmarterQueryClient();
  const { data, error } = useQuery(
    {
      queryKey: diagramQueryKey(recordLocator, "change-reach"),
      queryFn: ({ signal }) => fetchChangeReach(sessionContext, recordLocator, signal),
    },
    client,
  );
  if (error && !data) return null;
  if (data?.total === 0) return null;
  return (
    <Diagram
      title={gettext("What a change reaches")}
      intro={gettext("Everything that uses this resource, then everything that uses those, until nothing does.")}
    >
      <DiagramData data={data} error={null}>
        {(reach) => (
          <>
            <Verdict reach={reach} />
            <Columns reach={reach} recordLocator={recordLocator} onOpen={onOpen} />
          </>
        )}
      </DiagramData>
    </Diagram>
  );
}
