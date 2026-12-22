/**
 * SharingMap React Component
 *
 * A diagram of what an account's "Organization and sharing" settings result in: on the left, whose resources it can use,
 * and on the right, who can use its own. Resources flow from left to right. An account that is blocked by a switch, or
 * with which nothing is shared, is there too, and says why. It follows the form, before anything is saved: the api
 * decides who shares with whom, so that the diagram and the platform never disagree. See
 * smarter.apps.core.account.api.web.sharing_map.
 *
 * Props:
 * - account (NewAccount): The account, as the form has it.
 * - saved (NewAccount | undefined): The account as it is saved, or undefined for a new one.
 *
 * Usage:
 * <SharingMap account={row} saved={editing?.account} />
 */
import { Diagram, gettext, interpolate, ngettext, type DiagramTone } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { FLOW_MAP_CLASS, FlowMap, FlowStatus, type FlowCard } from "@/components/FlowMap";
import type { NewAccount, SharingAccount, SharingGroup, SharingSide } from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { isSharingMapReady, sharingMapQuery } from "@/lib/sharingMap";

type State = keyof SharingSide;

const ICONS: Record<State, string> = {
  shared: "ki-check-circle",
  refused: "ki-cross-circle",
  unshared: "ki-minus-circle",
};

const TONES: Record<State, DiagramTone> = {
  shared: "good",
  refused: "bad",
  unshared: "off",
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
function groupCards(state: State, group: SharingGroup, status: (other: SharingAccount | null) => string): FlowCard[] {
  const common = { tone: TONES[state], icon: ICONS[state], isJoined: state !== "unshared" };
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

function sideCards(side: SharingSide, status: (state: State, other: SharingAccount | null) => string): FlowCard[] {
  const states: State[] = ["shared", "refused", "unshared"];
  return states.flatMap((state) => groupCards(state, side[state], (other) => status(state, other)));
}

/** What stands on a side where nothing is shared. */
function emptyCard(title: string, status: string): FlowCard {
  return { key: "empty", tone: "off", icon: "ki-lock-2", title, status, isJoined: false };
}

function usesCards(side: SharingSide, account: NewAccount): FlowCard[] {
  const cards = sideCards(side, (state, other) => usesStatus(state, other, account));
  if (cards.some(({ isJoined }) => isJoined)) return cards;
  return [emptyCard(gettext("Only its own resources"), gettext("No other account shares with it")), ...cards];
}

function usedByCards(side: SharingSide, account: NewAccount): FlowCard[] {
  const cards = sideCards(side, usedByStatus);
  if (cards.some(({ isJoined }) => isJoined)) return cards;
  const nobody = account.shareScope
    ? emptyCard(gettext("No other account yet"), gettext("There is none in the group that it shares with"))
    : emptyCard(gettext("Nobody else"), gettext("It shares nothing"));
  return [nobody, ...cards];
}

/** The account itself, with what its two settings say. */
function Center({ account }: { account: NewAccount }) {
  const sharing = account.shareScope
    ? { tone: "good" as const, text: gettext("Shares its resources") }
    : { tone: "off" as const, text: gettext("Keeps its resources private") };
  const using = account.useSharedResources
    ? { tone: "good" as const, text: gettext("Accepts shared resources") }
    : { tone: "bad" as const, text: gettext("Refuses shared resources, except the Smarter account's") };
  return (
    <>
      <i className="ki-outline ki-bank fs-2x" aria-hidden="true" />
      <div className="fs-5 fw-bold mt-2 text-break">{account.companyName || gettext("This account")}</div>
      {[using, sharing].map(({ tone, text }) => (
        <FlowStatus key={text} tone={tone}>
          {text}
        </FlowStatus>
      ))}
    </>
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
      <FlowMap
        left={{ heading: gettext("Whose resources it can use"), cards: uses }}
        center={<Center account={account} />}
        right={{ heading: gettext("Who can use its resources"), cards: usedBy }}
        busy={isPlaceholderData}
      />
    );
  }

  return (
    <Diagram
      className={FLOW_MAP_CLASS}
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
