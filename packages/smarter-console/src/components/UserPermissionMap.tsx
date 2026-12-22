/**
 * UserPermissionMap React Component
 *
 * A diagram of what a user's permission settings result in: on the left, every account that they belong to, and
 * whether they manage every resource in it, and why; in the middle, their role and whether they can sign in; on the
 * right, what that lets them do, and what it doesn't, with what it would take. It follows the form, before anything is
 * saved: the api works it out from the platform's own rules, so that the diagram and the platform never disagree. See
 * smarter.apps.core.account.api.web.user_permission_map.
 *
 * Props:
 * - detail (UserDetail): The user, as the page shows them, with the account whose settings the form has.
 * - values (ExistingUser): The user's values, as the form has them.
 *
 * Usage:
 * <UserPermissionMap detail={detail} values={row} />
 */
import { Diagram, gettext, interpolate, ngettext, type DiagramTone } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { FLOW_MAP_CLASS, FlowMap, FlowStatus, type FlowCard } from "@/components/FlowMap";
import type {
  ExistingUser,
  PermissionAccount,
  PermissionScope,
  UserDetail,
  UserPermission,
  UserPermissionMap as Contract,
} from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { isPermissionPreview, userPermissionMapQuery } from "@/lib/userPermissionMap";

type Kind = UserPermission["kind"];
type State = UserPermission["state"];

const TONES: Record<State, DiagramTone> = {
  granted: "good",
  blocked: "bad",
  denied: "off",
};

const ICONS: Record<Kind, string> = {
  own_resources: "ki-profile-circle",
  shared_resources: "ki-share",
  manage_resources: "ki-setting-2",
  manage_users: "ki-people",
  manage_accounts: "ki-bank",
  django_admin: "ki-shield-tick",
  everything: "ki-crown",
};

function title(kind: Kind): string {
  switch (kind) {
    case "own_resources":
      return gettext("Use their own resources");
    case "shared_resources":
      return gettext("Use resources shared with them");
    case "manage_resources":
      return gettext("Manage everyone's resources");
    case "manage_users":
      return gettext("Add and change users");
    case "manage_accounts":
      return gettext("Change the accounts under theirs");
    case "django_admin":
      return gettext("Open the Django admin site");
    case "everything":
      return gettext("Read and change everything");
  }
}

/** The accounts of a permission, as words. */
function scopeText({ isEverywhere, accounts, more, hasHidden }: PermissionScope): string {
  if (isEverywhere) return gettext("every account");
  const parts = accounts.map(({ name }) => name);
  if (more > 0) {
    parts.push(interpolate(ngettext("%(count)s more account", "%(count)s more accounts", more), { count: more }));
  }
  if (hasHidden) parts.push(gettext("accounts that you can't see"));
  return parts.join(", ");
}

/** Says why the user has a permission, and where. */
function grantedStatus({ kind, reason, scope }: UserPermission): string {
  const accounts = scopeText(scope);
  if (kind === "django_admin") return reason === "superuser" ? gettext("As a superuser") : gettext("As staff");
  switch (reason) {
    case "superuser":
      return gettext("As a superuser, in every account");
    case "staff":
      return interpolate(gettext("As staff, in %(accounts)s"), { accounts });
    case "account_admin":
      return interpolate(gettext("As Account admin, in %(accounts)s"), { accounts });
    default:
      if (kind === "shared_resources") return interpolate(gettext("From %(accounts)s"), { accounts });
      return interpolate(gettext("In %(accounts)s"), { accounts });
  }
}

/** Says why the user hasn't a permission. */
function deniedStatus({ kind, reason }: UserPermission): string {
  switch (reason) {
    case "needs_admin":
      return gettext("Needs Account admin, or the Staff role");
    case "needs_staff":
      return gettext("Needs the Staff role");
    case "needs_superuser":
      return gettext("Needs the Superuser role");
    default:
      if (kind === "manage_accounts") return gettext("No account is under theirs");
      return gettext("No other account shares with theirs");
  }
}

function permissionStatus(permission: UserPermission): string {
  switch (permission.state) {
    case "granted":
      return grantedStatus(permission);
    case "blocked":
      return gettext("Blocked: they can't sign in");
    case "denied":
      return deniedStatus(permission);
  }
}

function permissionCards(permissions: UserPermission[]): FlowCard[] {
  return permissions.map((permission) => ({
    key: permission.kind,
    tone: TONES[permission.state],
    icon: ICONS[permission.kind],
    title: title(permission.kind),
    status: permissionStatus(permission),
    isJoined: permission.state !== "denied",
  }));
}

/** Says what the user is in one of their accounts. */
function accountStatus({ administers, isTest, isActive }: PermissionAccount): string {
  let status: string;
  switch (administers) {
    case "superuser":
      return gettext("Manages everything: superuser");
    case "staff":
      status = gettext("Manages every resource: staff");
      break;
    case "account_admin":
      status = gettext("Manages every resource: Account admin");
      break;
    case "no":
      status = gettext("Member: manages their own resources");
      break;
  }
  if (isTest) status = interpolate(gettext("Test user. %(status)s"), { status });
  if (!isActive) status = interpolate(gettext("Inactive account. %(status)s"), { status });
  return status;
}

function accountTone({ isTest, isActive }: PermissionAccount): DiagramTone {
  if (!isActive) return "off";
  if (isTest) return "warn";
  return "good";
}

function accountCards({ accounts, hiddenAccounts }: Contract): FlowCard[] {
  const cards: FlowCard[] = accounts.map((account) => ({
    key: account.accountNumber,
    tone: accountTone(account),
    icon: account.administers === "no" ? "ki-profile-circle" : "ki-shield-tick",
    title: account.name,
    status: accountStatus(account),
    isJoined: true,
    isHighlighted: account.isShown,
  }));
  if (hiddenAccounts > 0) {
    const hiddenTitle = interpolate(
      ngettext("%(count)s account that you can't see", "%(count)s accounts that you can't see", hiddenAccounts),
      { count: hiddenAccounts },
    );
    cards.push({
      key: "hidden",
      tone: "off",
      icon: "ki-lock-2",
      title: hiddenTitle,
      status: gettext("They belong to it too"),
      isJoined: true,
    });
  }
  if (cards.length === 0) {
    cards.push({
      key: "none",
      tone: "off",
      icon: "ki-lock-2",
      title: gettext("No account"),
      status: gettext("They belong to none"),
      isJoined: false,
    });
  }
  return cards;
}

const ROLES: Record<ExistingUser["role"], string> = {
  user: gettext("Role: User"),
  staff: gettext("Role: Staff"),
  superuser: gettext("Role: Superuser"),
};

/** The user, with their role and whether they can sign in. */
function Center({ values }: { values: ExistingUser }) {
  const name = `${values.firstName} ${values.lastName}`.trim() || values.username;
  return (
    <>
      <i className="ki-outline ki-user fs-2x" aria-hidden="true" />
      <div className="fs-5 fw-bold mt-2 text-break">{name}</div>
      <FlowStatus tone="good">{ROLES[values.role]}</FlowStatus>
      {values.isActive ? (
        <FlowStatus tone="good">{gettext("Can sign in")}</FlowStatus>
      ) : (
        <FlowStatus tone="bad">{gettext("Can't sign in: not active")}</FlowStatus>
      )}
    </>
  );
}

export function UserPermissionMap({ detail, values }: { detail: UserDetail; values: ExistingUser }) {
  const { data, error, isPlaceholderData } = useQuery({
    ...userPermissionMapQuery(detail, values),
    placeholderData: keepPreviousData,
  });

  function diagram() {
    if (error) return <p className="smarter-diagram-muted mb-0">{accountErrors(error).detail}</p>;
    if (!data) return <p className="smarter-diagram-muted mb-0">{gettext("Loading...")}</p>;
    return (
      <FlowMap
        left={{ heading: gettext("Their accounts"), cards: accountCards(data) }}
        center={<Center values={values} />}
        right={{ heading: gettext("What they can do"), cards: permissionCards(data.permissions) }}
        busy={isPlaceholderData}
      />
    );
  }

  return (
    <Diagram
      className={FLOW_MAP_CLASS}
      title={gettext("What these permissions do")}
      badge={isPermissionPreview(values, detail.user) ? gettext("Preview: not saved yet") : null}
      intro={gettext(
        "The user's accounts, their role and their switches flow into what they can do. It follows the form, including the settings of the account below, before anything is saved.",
      )}
    >
      {diagram()}
    </Diagram>
  );
}
