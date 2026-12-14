/**
 * The Add New User page's form: the account, and then the user's fields, with what each means. A CSV file, or cells pasted
 * from a spreadsheet, have a column for each of their users. See EntryForm.
 */
import { gettext, interpolate } from "@smarter/common";

import { AccountPicker } from "@/components/AccountPicker";
import { ResultBadge } from "@/components/Batch";
import { EntryForm, Switch, type EntryField, type EntryFormTexts, type EntrySection } from "@/components/EntryForm";
import { AccountAdminHelp, ReadOnlyAccount, RoleChoice, RoleHelp, TestUserHelp } from "@/components/userFields";
import type {
  AdministeredAccount,
  ConsoleLanguageOption,
  NewUser,
  NewUserAccount,
  NewUserResult,
  NewUsersOptions,
} from "@/contract.gen";
import { isDone, type NewUserRow, type TextField } from "@/lib/newUsers";

/** A result's label and the theme's color of its badge. */
function resultBadge(status: NewUserResult["status"]): { label: string; color: string } {
  switch (status) {
    case "new":
      return { label: gettext("Ready to add"), color: "primary" };
    case "existing":
      return { label: gettext("Existing user, will join the account"), color: "info" };
    case "member":
      return { label: gettext("Already in the account"), color: "secondary" };
    case "created":
      return { label: gettext("Created"), color: "success" };
    case "added":
      return { label: gettext("Added to the account"), color: "success" };
    case "refused":
      return { label: gettext("Can't be added"), color: "danger" };
  }
}

const TEXTS: EntryFormTexts = {
  column: (number) => interpolate(gettext("User %(number)s"), { number }),
  remove: (number) => interpolate(gettext("Remove user %(number)s"), { number }),
  // Translators: a field of one of several users, e.g. "Email, user 3".
  field: (field, number) => interpolate(gettext("%(field)s, user %(number)s"), { field, number }),
};

interface NewUserFormProps {
  rows: NewUserRow[];
  options: NewUsersOptions;
  /** The console's languages. */
  languages: ConsoleLanguageOption[];
  /** Whether users are being checked or added, so that none may change. */
  busy: boolean;
  /** What is in the Account box. */
  accountText: string;
  /** The account that it names, or null while the user types. */
  account: NewUserAccount | null;
  onAccountChange: (text: string, account: AdministeredAccount | null) => void;
  /** The language of new users' emails. */
  language: string;
  onLanguageChange: (language: string) => void;
  onChange: (id: string, values: Partial<NewUser>) => void;
  onRemove: (id: string) => void;
  /** Called with the cells of a spreadsheet that were pasted. */
  onPasteCells: (text: string) => void;
}

export function NewUserForm(props: NewUserFormProps) {
  const { rows, options, languages, busy, account, onChange } = props;

  /** A field that is typed. */
  function textField(
    name: TextField,
    label: string,
    help?: string,
    inputProps: { type?: string; placeholder?: string } = {},
  ): EntryField<NewUserRow> {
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
          disabled={busy || isDone(row)}
          onChange={(event) => onChange(row.id, { [name]: event.target.value })}
        />
      ),
    };
  }

  const sections: EntrySection<NewUserRow>[] = [
    {
      heading: gettext("Account"),
      fields: [
        {
          name: "account",
          label: gettext("Account"),
          help: options.canChooseAccount
            ? gettext(
                "The account that the user joins. Type part of its name, or its number, and choose one of the suggestions, which are the accounts that you may add users to.",
              )
            : gettext("The account that the user joins. It's the only one that you can add users to."),
          sharedControl: (controlProps) =>
            options.canChooseAccount ? (
              <>
                <AccountPicker
                  {...controlProps}
                  className="form-control form-control-sm"
                  shown={props.accountText}
                  purpose="addUsers"
                  placeholder={gettext("An account's name")}
                  disabled={busy}
                  onChange={props.onAccountChange}
                />
                {!account && <div className="form-text">{gettext("Choose one of the suggestions.")}</div>}
              </>
            ) : (
              <ReadOnlyAccount {...controlProps} account={account} />
            ),
        },
        {
          name: "language",
          label: gettext("Language of the emails"),
          help: gettext("The language of the emails that a user receives, beginning with their welcome email."),
          sharedControl: (controlProps) => (
            <select
              {...controlProps}
              className="form-select form-select-sm"
              value={props.language}
              disabled={busy}
              onChange={(event) => props.onLanguageChange(event.target.value)}
            >
              {languages.map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          ),
        },
      ],
    },
    {
      heading: gettext("Person"),
      help: gettext(
        "Someone who already has a user with this username and email address joins the account, and keeps their name, password and role.",
      ),
      fields: [
        textField("email", gettext("Email"), gettext("Required. The address that they sign in with."), {
          type: "email",
        }),
        textField("firstName", gettext("First name"), gettext("Required.")),
        textField("lastName", gettext("Last name"), gettext("Required.")),
        textField(
          "username",
          gettext("Username"),
          gettext(
            "Identifies the user on the platform, e.g. as the owner of their resources. Leave it empty to make one from their name, e.g. alovelace for Ada Lovelace.",
          ),
          { placeholder: gettext("Automatic") },
        ),
        textField(
          "password",
          gettext("Password"),
          gettext(
            "Leave it empty to create a random one. A new user can change it with Forgot Password on the sign-in page.",
          ),
          { type: "password", placeholder: gettext("Optional") },
        ),
        {
          name: "sendPasswordEmail",
          label: gettext("Email the password"),
          help: gettext(
            "Sends a new user their password, entered or random, in a plain-text email of its own. If it's off, tell them the password that you entered, or have them choose their own with Forgot Password. It starts as the platform's enable_new_user_password_email switch is set, and what you choose here is for this user only.",
          ),
          control: (row, controlProps) => (
            <Switch
              {...controlProps}
              // test users get no emails.
              checked={row.sendPasswordEmail && !row.isTest}
              disabled={busy || isDone(row) || row.isTest}
              onChange={(sendPasswordEmail) => onChange(row.id, { sendPasswordEmail })}
            />
          ),
        },
      ],
    },
    {
      heading: gettext("Permissions"),
      help: gettext("What the user may do, beyond using their own resources."),
      fields: [
        {
          name: "role",
          label: gettext("Role"),
          help: <RoleHelp withSuperuser={options.canAddSuperusers} />,
          control: (row, controlProps) => (
            <RoleChoice
              {...controlProps}
              role={row.role}
              // a file may ask for a superuser, whom the api refuses unless a superuser adds them.
              withSuperuser={options.canAddSuperusers}
              disabled={busy || isDone(row)}
              onChange={(role) => onChange(row.id, { role })}
            />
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
              disabled={busy || isDone(row) || row.role !== "user"}
              onChange={(isAccountAdmin) => onChange(row.id, { isAccountAdmin })}
            />
          ),
        },
      ],
    },
    {
      heading: gettext("Testing"),
      help: gettext("Only for developers of the platform itself."),
      fields: [
        {
          name: "isTest",
          label: gettext("Test user"),
          help: <TestUserHelp />,
          control: (row, controlProps) => (
            <Switch
              {...controlProps}
              checked={row.isTest}
              disabled={busy || isDone(row)}
              onChange={(isTest) => onChange(row.id, { isTest })}
            />
          ),
        },
      ],
    },
  ];

  return (
    <EntryForm
      rows={rows}
      sections={sections}
      busy={busy}
      texts={TEXTS}
      result={(row) => row.result && <ResultBadge {...resultBadge(row.result.status)} message={row.result.message} />}
      isRefused={(row) => row.result?.status === "refused"}
      onRemove={props.onRemove}
      onPasteCells={props.onPasteCells}
    />
  );
}
