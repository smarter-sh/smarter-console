/**
 * SharingMap React Component
 *
 * A diagram of what an account's "Organization and sharing" settings result in: on the left, whose resources it can use,
 * and on the right, who can use its own. Resources flow from left to right. An account that is blocked by a switch, or
 * with which nothing is shared, is there too, and says why. It follows the form, before anything is saved: the api
 * decides who shares with whom, so that the diagram and the platform never disagree. See
 * smarter.apps.account.api.web.sharing_map.
 *
 * Props:
 * - account (NewAccount): The account, as the form has it.
 * - saved (NewAccount | undefined): The account as it is saved, or undefined for a new one.
 *
 * Usage:
 * <SharingMap account={row} saved={editing?.account} />
 */
import { Diagram, gettext, interpolate, ngettext } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId } from "react";

import type { NewAccount, SharingAccount, SharingGroup, SharingSide } from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { isSharingMapReady, sharingMapQuery } from "@/lib/sharingMap";

import "./SharingMap.css";

type State = keyof SharingSide;

/** A card on either side: an account, or words that stand for several, or for none. */
interface Card {
  key: string;
  state: State;
  icon: string;
  title: string;
  status: string;
  /** Whether a line joins it to the account. */
  isJoined: boolean;
}

/** As in SharingMap.css. */
const CARD_HEIGHT = 64;
const CARD_GAP = 10;
const LINES_WIDTH = 72;

const ICONS: Record<State, string> = {
  shared: "ki-check-circle",
  refused: "ki-cross-circle",
  unshared: "ki-minus-circle",
};

/** Says what sharing does between the account and one whose resources it could use. */
function usesStatus(state: State, other: SharingAccount | null, account: NewAccount): string {
  switch (state) {
    case "shared":
      return other?.isPlatform
        ? gettext("The Smarter account: shares with everyone")
        : gettext("Shares with this account");
    case "refused":
      if (!account.useSharedResources) return gettext("Blocked: this account's switch is off");
      if (other?.refusedBy) {
        return interpolate(gettext("Blocked: the switch of %(name)s is off"), { name: other.refusedBy });
      }
      return gettext("Blocked: a switch above this account is off");
    case "unshared":
      return gettext("Doesn't share with this account");
  }
}

/** Says what sharing does between the account and one that could use its resources. */
function usedByStatus(state: State, other: SharingAccount | null): string {
  switch (state) {
    case "shared":
      return gettext("Can use its resources");
    case "refused":
      if (other?.refusedBy === other?.name) return gettext("Blocked: its own switch is off");
      if (other?.refusedBy) {
        return interpolate(gettext("Blocked: the switch of %(name)s is off"), { name: other.refusedBy });
      }
      return gettext("Blocked: a switch above it is off");
    case "unshared":
      return other?.isAbove ? gettext("Is above it, but can't use them") : gettext("Can't use its resources");
  }
}

/** A group's cards: its accounts, and one for those that it doesn't name. */
function groupCards(state: State, group: SharingGroup, status: (other: SharingAccount | null) => string): Card[] {
  const common = { state, icon: ICONS[state], isJoined: state !== "unshared" };
  const cards = group.accounts.map((other) => ({
    ...common,
    key: other.accountNumber,
    title: other.name,
    status: status(other),
  }));
  if (group.more > 0) {
    const title = interpolate(ngettext("%(count)s more account", "%(count)s more accounts", group.more), {
      count: group.more,
    });
    cards.push({ ...common, key: `${state}-more`, title, status: status(null) });
  }
  if (group.hasHidden) {
    cards.push({
      ...common,
      key: `${state}-hidden`,
      title: gettext("Accounts that you can't see"),
      status: status(null),
    });
  }
  return cards;
}

function sideCards(side: SharingSide, status: (state: State, other: SharingAccount | null) => string): Card[] {
  const states: State[] = ["shared", "refused", "unshared"];
  return states.flatMap((state) => groupCards(state, side[state], (other) => status(state, other)));
}

/** What stands on a side where nothing is shared. */
function emptyCard(title: string, status: string): Card {
  return { key: "empty", state: "unshared", icon: "ki-lock-2", title, status, isJoined: false };
}

function usesCards(side: SharingSide, account: NewAccount): Card[] {
  const cards = sideCards(side, (state, other) => usesStatus(state, other, account));
  if (cards.some(({ isJoined }) => isJoined)) return cards;
  return [emptyCard(gettext("Only its own resources"), gettext("No other account shares with it")), ...cards];
}

function usedByCards(side: SharingSide, account: NewAccount): Card[] {
  const cards = sideCards(side, usedByStatus);
  if (cards.some(({ isJoined }) => isJoined)) return cards;
  const nobody = account.shareScope
    ? emptyCard(gettext("No other account yet"), gettext("There is none in the group that it shares with"))
    : emptyCard(gettext("Nobody else"), gettext("It shares nothing"));
  return [nobody, ...cards];
}

/**
 * The lines between one side's cards and the account.
 *
 * @param cards - The cards, from top to bottom.
 * @param isInward - Whether resources flow from the cards to the account, rather than from it to them.
 */
function Lines({ cards, isInward, className }: { cards: Card[]; isInward: boolean; className: string }) {
  const height = cards.length * (CARD_HEIGHT + CARD_GAP) - CARD_GAP;
  const middle = height / 2;
  return (
    <svg
      className={`smarter-sharing-map-lines smarter-sharing-map-body ${className}`}
      width={LINES_WIDTH}
      height={height}
      viewBox={`0 0 ${LINES_WIDTH} ${height}`}
      aria-hidden="true"
    >
      {cards.map(({ key, state, isJoined }, index) => {
        if (!isJoined) return null;
        const y = index * (CARD_HEIGHT + CARD_GAP) + CARD_HEIGHT / 2;
        const [from, to] = isInward ? [y, middle] : [middle, y];
        const half = LINES_WIDTH / 2;
        // the curve's own middle, which is where a blocked one is crossed out.
        const center = (y + middle) / 2;
        return (
          <g key={key} data-state={state}>
            <path d={`M2,${from} C${half},${from} ${half},${to} ${LINES_WIDTH - 8},${to}`} />
            {state === "shared" ? (
              <polygon points={`${LINES_WIDTH - 10},${to - 5} ${LINES_WIDTH},${to} ${LINES_WIDTH - 10},${to + 5}`} />
            ) : (
              <>
                <circle cx={half} cy={center} r={9} />
                <path
                  d={`M${half - 3.5},${center - 3.5} l7,7 m0,-7 l-7,7`}
                  style={{ strokeDasharray: "none", strokeLinecap: "round" }}
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Cards({ cards, heading, className }: { cards: Card[]; heading: string; className: string }) {
  const headingId = useId();
  return (
    <>
      <div id={headingId} className={`smarter-sharing-map-heading fs-6 fw-bold ${className}`}>
        {heading}
      </div>
      <ul className={`smarter-sharing-map-cards smarter-sharing-map-body ${className}`} aria-labelledby={headingId}>
        {cards.map(({ key, state, icon, title, status }) => (
          <li key={key} className="smarter-sharing-map-card" data-state={state}>
            <i className={`ki-outline ${icon} fs-2`} aria-hidden="true" />
            <div className="overflow-hidden">
              <div className="fs-6 fw-semibold text-truncate" title={title}>
                {title}
              </div>
              <div className="smarter-sharing-map-status fs-8 fw-semibold text-truncate" title={status}>
                {status}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The account itself, with what its two settings say. */
function Center({ account }: { account: NewAccount }) {
  const sharing = account.shareScope
    ? { state: "shared", text: gettext("Shares its resources") }
    : { state: "unshared", text: gettext("Keeps its resources private") };
  const using = account.useSharedResources
    ? { state: "shared", text: gettext("Accepts shared resources") }
    : { state: "refused", text: gettext("Refuses shared resources, except the Smarter account's") };
  return (
    <div className="smarter-sharing-map-body smarter-sharing-map-center smarter-sharing-map-account text-center">
      <i className="ki-outline ki-bank fs-2x" aria-hidden="true" />
      <div className="fs-5 fw-bold mt-2 text-break">{account.companyName || gettext("This account")}</div>
      {[using, sharing].map(({ state, text }) => (
        <div key={text} data-state={state} className="smarter-sharing-map-status fs-7 fw-semibold mt-1">
          {text}
        </div>
      ))}
    </div>
  );
}

/** Whether the form's sharing differs from what is saved. */
function isPreview(account: NewAccount, saved: NewAccount | undefined): boolean {
  if (!saved) return false;
  return (
    account.parent !== saved.parent ||
    account.shareScope !== saved.shareScope ||
    account.useSharedResources !== saved.useSharedResources
  );
}

export function SharingMap({ account, saved }: { account: NewAccount; saved?: NewAccount }) {
  const { data, error, isPlaceholderData } = useQuery({
    ...sharingMapQuery(account, saved?.accountNumber ?? ""),
    // while the name of a parent is being typed, the diagram stays as it was.
    enabled: isSharingMapReady(account),
    placeholderData: keepPreviousData,
  });

  function diagram() {
    // e.g. a new account that has no parent yet, which the api asks for.
    if (error) return <p className="smarter-diagram-muted mb-0">{accountErrors(error).detail}</p>;
    if (!data) return <p className="smarter-diagram-muted mb-0">{gettext("Loading...")}</p>;
    const uses = usesCards(data.uses, account);
    const usedBy = usedByCards(data.usedBy, account);
    return (
      <div className="smarter-sharing-map-grid" aria-busy={isPlaceholderData}>
        <Cards cards={uses} heading={gettext("Whose resources it can use")} className="smarter-sharing-map-uses" />
        <Lines cards={uses} isInward className="smarter-sharing-map-uses-lines" />
        <Center account={account} />
        <Lines cards={usedBy} isInward={false} className="smarter-sharing-map-used-by-lines" />
        <Cards cards={usedBy} heading={gettext("Who can use its resources")} className="smarter-sharing-map-used-by" />
      </div>
    );
  }

  return (
    <Diagram
      className="smarter-sharing-map"
      title={gettext("What these settings do")}
      badge={isPreview(account, saved) ? gettext("Preview: not saved yet") : null}
      intro={gettext(
        "Resources flow from left to right. Whoever can use a resource still can't change it: only its own account can.",
      )}
    >
      {diagram()}
    </Diagram>
  );
}
