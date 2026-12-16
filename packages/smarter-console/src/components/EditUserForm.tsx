/**
 * The Users page's form: an existing user's fields, with what each means. See EntryForm, and NewUserForm for new ones.
 * The Permissions section ends with a diagram of what the user's permissions result in: see UserPermissionMap.
 */
import { gettext, interpolate } from "@smarter/common";

import { EntryForm, Switch, type EntryField, type EntrySection } from "@/components/EntryForm";
import { UserAccounts } from "@/components/UserAccounts";
import { UserPermissionMap } from "@/components/UserPermissionMap";
import { AccountAdminHelp, RoleChoice, RoleHelp, TestUserHelp } from "@/components/userFields";
import type { ConsoleCookies, ConsoleLanguageOption, ExistingUser, UserDetail } from "@/contract.gen";

type Row = ExistingUser & { id: string };

/** With one column, there is nothing to number. */
const TEXTS = { column: String, remove: String, field: (label: string) => label };

interface EditUserFormProps {
  cookies: ConsoleCookies;
  detail: UserDetail;
  /** The values in the form. */
  values: ExistingUser;
  /** The console's languages. */
  languages: ConsoleLanguageOption[];
  /** Whether the user is being saved, so that nothing may change. */
  busy: boolean;
  /** Whether some values aren't saved yet. */
  hasChanges: boolean;
  onChange: (values: Partial<ExistingUser>) => void;
  /** Shows the user's place in another of their accounts. */
  onAccountChange: (accountNumber: string) => void;
  /** Called with the user once they were added to an account, or removed from one. */
  onAccountsChanged: (detail: UserDetail) => void;
}

/** What the signed-in user may do with the user's accounts. */
function accountsHelp({ canAddAccounts, canRemoveAccounts }: UserDetail): string | undefined {
  if (canRemoveAccounts) {
    return gettext(
      "Adding or removing an account is saved at once. A user who is added is sent the account's welcome email, and the console opens in that account the next time that they sign in. Removing one deletes what the user owns there.",
    );
  }
  if (canAddAccounts) {
    return gettext(
      "Adding an account is saved at once. The user is sent the account's welcome email, and the console opens in that account the next time that they sign in. They can't be removed from their only account.",
    );
  }
  return undefined;
}

export function EditUserForm(props: EditUserFormProps) {
  const { cookies, detail, values, languages, busy, hasChanges, onChange, onAccountChange, onAccountsChanged } = props;
  const isDisabled = (name: keyof ExistingUser) => busy || detail.lockedFields.includes(name);

  function textField(
    name: "email" | "firstName" | "lastName" | "username" | "password",
    label: string,
    help: string,
    inputProps: { type?: string; placeholder?: string } = {},
  ): EntryField<Row> {
    const { type = "text", placeholder } = inputProps;
    return {
      name,
      label,
      help,
      control: (row, controlProps) => (
        <input
          {...controlProps}
          className="form-control form-control-sm"
          type={type}
          autoComplete={type === "password" ? "new-password" : "off"}
          placeholder={placeholder}
          value={row[name]}
          disabled={isDisabled(name)}
          onChange={(event) => onChange({ [name]: event.target.value })}
        />
      ),
    };
  }

  const sections: EntrySection<Row>[] = [
    {
      heading: gettext("Person"),
      fields: [
        textField("email", gettext("Email"), gettext("Required. The address that they sign in with."), {
          type: "email",
        }),
        textField("firstName", gettext("First name"), gettext("Required.")),
        textField("lastName", gettext("Last name"), gettext("Required.")),
        textField(
          "username",
          gettext("Username"),
          gettext("Identifies the user on the platform, e.g. as the owner of their resources. It can't be changed."),
        ),
        textField(
          "password",
          gettext("New password"),
          gettext(
            "Leave it empty to keep the one that they have. Nobody is emailed the new one, so tell them what it is.",
          ),
          { type: "password", placeholder: gettext("Unchanged") },
        ),
      ],
    },
    {
      heading: gettext("Permissions"),
      help: gettext("What the user may do, beyond using their own resources."),
      footer: (row) => <UserPermissionMap detail={detail} values={row} />,
      fields: [
        {
          name: "role",
          label: gettext("Role"),
          help: <RoleHelp withSuperuser={detail.canMakeSuperuser} />,
          control: (row, controlProps) => (
            <RoleChoice
              {...controlProps}
              role={row.role}
              withSuperuser={detail.canMakeSuperuser}
              disabled={isDisabled("role")}
              onChange={(role) => onChange({ role })}
            />
          ),
        },
        {
          name: "isActive",
          label: gettext("Active"),
          help: gettext(
            "Whether the user can sign in. Turn it off, rather than deleting them, to keep their resources.",
          ),
          control: (row, controlProps) => (
            <Switch
              {...controlProps}
              checked={row.isActive}
              disabled={isDisabled("isActive")}
              onChange={(isActive) => onChange({ isActive })}
            />
          ),
        },
      ],
    },
    {
      heading: gettext("Accounts"),
      help: gettext("The accounts that the user belongs to. In each, they have resources and settings of their own."),
      fields: [
        {
          name: "accounts",
          label: gettext("Accounts"),
          help: accountsHelp(detail),
          sharedControl: () => (
            <UserAccounts
              cookies={cookies}
              detail={detail}
              busy={busy}
              hasChanges={hasChanges}
              onShow={onAccountChange}
              onChanged={onAccountsChanged}
            />
          ),
        },
      ],
    },
  ];
  if (detail.account) {
    sections.push({
      heading: interpolate(gettext("Settings in %(account)s"), { account: detail.account.name }),
      help: gettext("These are the user's in this account only."),
      fields: [
        {
          name: "language",
          label: gettext("Language of the emails"),
          help: gettext("The language of the emails that a user receives, beginning with their welcome email."),
          control: (row, controlProps) => (
            <select
              {...controlProps}
              className="form-select form-select-sm"
              value={row.language}
              disabled={isDisabled("language")}
              onChange={(event) => onChange({ language: event.target.value })}
            >
              {languages.map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          ),
        },
        {
          name: "isAccountAdmin",
          label: gettext("Account admin"),
          help: <AccountAdminHelp />,
          control: (row, controlProps) => (
            <Switch
              {...controlProps}
              checked={row.isAccountAdmin}
              disabled={isDisabled("isAccountAdmin")}
              onChange={(isAccountAdmin) => onChange({ isAccountAdmin })}
            />
          ),
        },
        {
          name: "isTest",
          label: gettext("Test user"),
          help: <TestUserHelp />,
          control: (row, controlProps) => (
            <Switch
              {...controlProps}
              checked={row.isTest}
              disabled={isDisabled("isTest")}
              onChange={(isTest) => onChange({ isTest })}
            />
          ),
        },
      ],
    });
  }

  return <EntryForm rows={[{ ...values, id: String(detail.id) }]} sections={sections} busy={busy} texts={TEXTS} />;
}
