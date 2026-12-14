/** The fields that the forms for new and existing users share. See NewUserForm and EditUserForm. */
import { gettext } from "@smarter/common";

import type { ControlProps } from "@/components/EntryForm";
import type { ExistingUser, NewUserAccount } from "@/contract.gen";
import { accountLabel } from "@/lib/administeredAccounts";

/** What each role means. */
export function RoleHelp({ withSuperuser }: { withSuperuser: boolean }) {
  const roles = [
    { name: gettext("User"), help: gettext("works with their own resources, and those shared with them.") },
    {
      name: gettext("Staff"),
      help: gettext("also administer every account that they belong to, and can open the Django admin site."),
    },
  ];
  if (withSuperuser) {
    roles.push({ name: gettext("Superuser"), help: gettext("can read and change everything, in every account.") });
  }
  return (
    <ul className="ps-5 mb-0">
      {roles.map(({ name, help }) => (
        <li key={name}>
          <span className="fw-semibold text-gray-900">{name}</span> {help}
        </li>
      ))}
    </ul>
  );
}

export function AccountAdminHelp() {
  return gettext(
    "Manages every resource in this account, e.g. a teaching assistant or a department's manager. It gives no rights in other accounts, nor access to the Django admin site. Staff and superusers always have it.",
  );
}

export function TestUserHelp() {
  return gettext(
    "Never for real people. Test users get no emails, are left out of progress reports, and are deleted, with everything they own in this account, whenever the platform's unit tests run.",
  );
}

type Role = ExistingUser["role"];

interface RoleChoiceProps extends ControlProps {
  role: Role;
  /** Whether the user may choose a superuser, as only a superuser may. One who is already a superuser shows as one. */
  withSuperuser: boolean;
  disabled: boolean;
  onChange: (role: Role) => void;
}

export function RoleChoice({ role, withSuperuser, onChange, ...selectProps }: RoleChoiceProps) {
  return (
    <select
      {...selectProps}
      className="form-select form-select-sm"
      value={role}
      onChange={(event) => onChange(event.target.value as Role)}
    >
      <option value="user">{gettext("User")}</option>
      <option value="staff">{gettext("Staff")}</option>
      {(withSuperuser || role === "superuser") && <option value="superuser">{gettext("Superuser")}</option>}
    </select>
  );
}

/** The account, where there is no other to choose. */
export function ReadOnlyAccount({ account, ...inputProps }: ControlProps & { account: NewUserAccount | null }) {
  return (
    <input
      {...inputProps}
      className="form-control form-control-sm form-control-solid"
      type="text"
      readOnly
      value={account ? accountLabel(account) : ""}
    />
  );
}
