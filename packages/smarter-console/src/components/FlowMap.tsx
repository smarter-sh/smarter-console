/**
 * FlowMap React Component
 *
 * The drawing of a diagram where something flows from cards on the left, through one card in the middle, to cards on
 * the right: e.g. resources from the accounts that share them, through an account, to the accounts that use its own
 * (SharingMap), or a user's accounts, through the user, to what they may do (UserPermissionMap). A line joins each card
 * to the middle; one that is blocked is crossed out, and a card that no line joins stands for what doesn't flow. Put
 * it in a Diagram, whose className is FLOW_MAP_CLASS.
 *
 * Props:
 * - left (FlowSide): The cards that flow into the middle, with their heading.
 * - center (ReactNode): The middle card's content.
 * - right (FlowSide): The cards that the middle flows to, with their heading.
 * - busy (boolean): Whether the diagram is being worked out again, so that it is dimmed.
 *
 * Usage:
 * <Diagram className={FLOW_MAP_CLASS} title={...} intro={...}>
 *   <FlowMap left={{ heading, cards }} center={<Center />} right={{ heading, cards }} busy={isPlaceholderData} />
 * </Diagram>
 */
import type { DiagramTone } from "@smarter/common";
import { useId, type ReactNode } from "react";

import "./FlowMap.css";

/** The class of the Diagram that holds a FlowMap. */
export const FLOW_MAP_CLASS = "smarter-flow-map";

/** A card on either side. */
export interface FlowCard {
  key: string;
  /** good: it flows; bad: it is blocked; off: nothing flows; warn: look at this. */
  tone: DiagramTone;
  icon: string;
  title: string;
  status: string;
  /** Whether a line joins it to the middle. */
  isJoined: boolean;
  /** Whether it stands out from the others, e.g. as the one that the form is about. */
  isHighlighted?: boolean;
}

export interface FlowSide {
  heading: string;
  cards: FlowCard[];
}

/** As in FlowMap.css. */
const CARD_HEIGHT = 64;
const CARD_GAP = 10;
const LINES_WIDTH = 72;

/**
 * The lines between one side's cards and the middle.
 *
 * @param cards - The cards, from top to bottom.
 * @param isInward - Whether it flows from the cards to the middle, rather than from the middle to them.
 */
function Lines({ cards, isInward, className }: { cards: FlowCard[]; isInward: boolean; className: string }) {
  const height = cards.length * (CARD_HEIGHT + CARD_GAP) - CARD_GAP;
  const middle = height / 2;
  return (
    <svg
      className={`smarter-flow-map-lines smarter-flow-map-body ${className}`}
      width={LINES_WIDTH}
      height={height}
      viewBox={`0 0 ${LINES_WIDTH} ${height}`}
      aria-hidden="true"
    >
      {cards.map(({ key, tone, isJoined }, index) => {
        if (!isJoined) return null;
        const y = index * (CARD_HEIGHT + CARD_GAP) + CARD_HEIGHT / 2;
        const [from, to] = isInward ? [y, middle] : [middle, y];
        const half = LINES_WIDTH / 2;
        // the curve's own middle, which is where a blocked one is crossed out.
        const center = (y + middle) / 2;
        return (
          <g key={key} data-tone={tone}>
            <path d={`M2,${from} C${half},${from} ${half},${to} ${LINES_WIDTH - 8},${to}`} />
            {tone === "bad" ? (
              <>
                <circle cx={half} cy={center} r={9} />
                <path
                  d={`M${half - 3.5},${center - 3.5} l7,7 m0,-7 l-7,7`}
                  style={{ strokeDasharray: "none", strokeLinecap: "round" }}
                />
              </>
            ) : (
              <polygon points={`${LINES_WIDTH - 10},${to - 5} ${LINES_WIDTH},${to} ${LINES_WIDTH - 10},${to + 5}`} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Cards({ heading, cards, className }: FlowSide & { className: string }) {
  const headingId = useId();
  return (
    <>
      <div id={headingId} className={`smarter-flow-map-heading fs-6 fw-bold ${className}`}>
        {heading}
      </div>
      <ul className={`smarter-flow-map-cards smarter-flow-map-body ${className}`} aria-labelledby={headingId}>
        {cards.map(({ key, tone, icon, title, status, isHighlighted }) => (
          <li
            key={key}
            className="smarter-flow-map-card"
            data-tone={tone}
            data-highlighted={isHighlighted || undefined}
            aria-current={isHighlighted || undefined}
          >
            <i className={`ki-outline ${icon} fs-2`} aria-hidden="true" />
            <div className="overflow-hidden">
              <div className="fs-6 fw-semibold text-truncate" title={title}>
                {title}
              </div>
              <div className="smarter-flow-map-status fs-8 fw-semibold text-truncate" title={status}>
                {status}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** A line of the middle card, in a tone. */
export function FlowStatus({ tone, children }: { tone: DiagramTone; children: ReactNode }) {
  return (
    <div data-tone={tone} className="smarter-flow-map-status fs-7 fw-semibold mt-1">
      {children}
    </div>
  );
}

export interface FlowMapProps {
  left: FlowSide;
  center: ReactNode;
  right: FlowSide;
  busy?: boolean;
}

export function FlowMap({ left, center, right, busy = false }: FlowMapProps) {
  return (
    <div className="smarter-flow-map-grid" aria-busy={busy}>
      <Cards {...left} className="smarter-flow-map-left" />
      <Lines cards={left.cards} isInward className="smarter-flow-map-left-lines" />
      <div className="smarter-flow-map-body smarter-flow-map-center text-center">{center}</div>
      <Lines cards={right.cards} isInward={false} className="smarter-flow-map-right-lines" />
      <Cards {...right} className="smarter-flow-map-right" />
    </div>
  );
}
