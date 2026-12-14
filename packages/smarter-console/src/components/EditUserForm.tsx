/** The Users page's form: an existing user's fields, with what each means. See EntryForm, and NewUserForm for new ones. */
import { gettext } from "@smarter/common";

import { EntryForm, Switch, type ControlProps, type EntryField, type EntrySection } from "@/components/EntryForm";
import { AccountAdminHelp, ReadOnlyAccount, RoleChoice, RoleHelp, TestUserHelp } from "@/components/userFields";
import type { ConsoleLanguageOption, ExistingUser, UserDetail } from "@/contract.gen";
import { accountLabel } from "@/lib/administeredAccounts";

type Row = ExistingUser & { id: string };

/** With one column, there is nothing to number. */
const TEXTS = { column: String, remove: String, field: (label: string) => label };

interface EditUserFormProps {
  detail: UserDetail;
  /** The values in the form. */
  values: ExistingUser;
  /** The console's languages. */
  languages: ConsoleLanguageOption[];
  /** Whether the user is being saved, so that nothing may change. */
  busy: boolean;
  onChange: (values: Partial<ExistingUser>) => void;
  /** Shows the user's place in another of their accounts. */
  onAccountChange: (accountNumber: string) => void;
}

export function EditUserForm({ detail, values, languages, busy, onChange, onAccountChange }: EditUserFormProps) {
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

  function accountControl(controlProps: ControlProps) {
    if (detail.accounts.length < 2) return <ReadOnlyAccount {...controlProps} account={detail.account} />;
    return (
      <select
        {...controlProps}
        className="form-select form-select-sm"
        value={detail.account?.accountNumber}
        disabled={busy}
        onChange={(event) => onAccountChange(event.target.value)}
      >
        {detail.accounts.map((account) => (
          <option key={account.accountNumber} value={account.accountNumber}>
            {accountLabel(account)}
          </option>
        ))}
      </select>
    );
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
      heading: gettext("Account"),
      help: gettext(
        "These are the user's settings in this account. They have their own in each account that they're in.",
      ),
      fields: [
        {
          name: "account",
          label: gettext("Account"),
          help:
            detail.accounts.length > 1
              ? gettext("The user is in several accounts. Choose one to see and change their settings there.")
              : undefined,
          sharedControl: accountControl,
        },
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
              // staff and superusers always administer the account.
              checked={row.isAccountAdmin || row.role !== "user"}
              disabled={isDisabled("isAccountAdmin") || row.role !== "user"}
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
    },
  ];

  return <EntryForm rows={[{ ...values, id: String(detail.id) }]} sections={sections} busy={busy} texts={TEXTS} />;
}
