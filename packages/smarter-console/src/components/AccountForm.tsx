/**
 * The form of the Account page and of the page that adds accounts: an account's fields, with what each means. A CSV
 * file, or cells pasted from a spreadsheet, have a column for each of their new accounts. A created account links to the
 * page that adds its users. See EntryForm.
 */
import { currentLanguage, gettext, interpolate, interpolateNodes } from "@smarter/common";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router";

import { AccountPicker } from "@/components/AccountPicker";
import { ResultBadge } from "@/components/Batch";
import { EntryForm, Switch, type ControlProps, type EntryFormTexts } from "@/components/EntryForm";
import { SharingMap } from "@/components/SharingMap";
import { SuggestionBox } from "@/components/SuggestionBox";
import type {
  AccountDetail,
  AdministeredAccount,
  ConsoleLanguageOption,
  NewAccount,
  NewAccountResult,
  NewAccountsOptions,
  Regions,
} from "@/contract.gen";
import { accountLabel, useParentAccount } from "@/lib/administeredAccounts";
import { ACCOUNT_PARAMETER, ADD_USERS_PATH } from "@/lib/const";
import {
  isSwitchField,
  SHARE_UNCHANGED,
  shareAudiences,
  type AccountSwitchField,
  type AccountTextField,
  type Audience,
  type NewAccountRow,
} from "@/lib/newAccounts";
import { regionsQuery } from "@/lib/regions";

/** A field of the form. Without choices, it is typed, except the parent, who to share with, the time zone, the
 * currency and the region: see control(). */
interface Field {
  name: AccountTextField;
  label: string;
  help?: ReactNode;
  placeholder?: string;
  choices?: Audience[];
}

/** A field that is on or off. */
interface SwitchField {
  name: AccountSwitchField;
  label: string;
  help: string;
}

interface Section {
  heading: string;
  help?: string;
  fields: (Field | SwitchField)[];
  /** Whether the section ends with the diagram of what its fields result in. */
  hasSharingMap?: boolean;
}

const TEXTS: EntryFormTexts = {
  column: (number) => interpolate(gettext("Account %(number)s"), { number }),
  remove: (number) => interpolate(gettext("Remove account %(number)s"), { number }),
  // Translators: a field of one of several accounts, e.g. "Country, account 3".
  field: (field, number) => interpolate(gettext("%(field)s, account %(number)s"), { field, number }),
};

/** A result's label and the theme's color of its badge. */
function resultBadge(status: NewAccountResult["status"]): { label: string; color: string } {
  switch (status) {
    case "new":
      return { label: gettext("Ready to create"), color: "primary" };
    case "created":
      return { label: gettext("Created"), color: "success" };
    case "refused":
      return { label: gettext("Can't be created"), color: "danger" };
  }
}

/** Codes as choices, each with its name in the console's language, by name. */
function namedChoices(codes: string[], type: "region" | "currency"): Audience[] {
  const names = new Intl.DisplayNames(currentLanguage(), { type });
  const choices = codes.map((code) => ({ value: code, label: `${names.of(code) ?? code} (${code})` }));
  return choices.sort((a, b) => a.label.localeCompare(b.label));
}

/** A field's help, with a link to the standard that its codes are from. */
function standardHelp(text: string, standard: string, url: string): ReactNode {
  return interpolateNodes(text, {
    standard: (
      <a href={url} target="_blank" rel="noopener noreferrer">
        {standard}
      </a>
    ),
  });
}

/** What an empty Parent account box says. */
function parentPlaceholder(canAddTopLevel: boolean, editing: AccountDetail | undefined): string {
  if (editing?.parentLabel) return editing.parentLabel;
  if (editing || canAddTopLevel) return gettext("None: a top-level, billable account");
  return gettext("An account's name");
}

function parentHelp(canAddTopLevel: boolean, editing: AccountDetail | undefined): string {
  if (canAddTopLevel) {
    return gettext(
      "The account above this one, e.g. the company that a department belongs to. This account's users can use whatever the accounts above it share with the accounts under them. It doesn't work the other way: the parent can't see this account's resources. Type part of its name, or its number. Leave it empty for a top-level account, whose owner is billed for its usage.",
    );
  }
  if (editing) {
    return gettext(
      "The account above this one, e.g. the company that a department belongs to. This account's users can use whatever the accounts above it share with the accounts under them. Only a superuser can change it.",
    );
  }
  return gettext(
    "Required. The account above this one, e.g. the company that a department belongs to. This account's users can use whatever the accounts above it share with the accounts under them. It doesn't work the other way: the parent can't see this account's resources. Type part of its name, or its number.",
  );
}

/**
 * The form's fields. A function, so that the texts are translated when the form renders.
 *
 * @param options - The user's choices.
 * @param languages - The console's languages.
 * @param canAddTopLevel - Whether the user may leave an account without a parent, whose owner is billed.
 * @param editing - The account that the form changes, or undefined for new ones.
 */
function sections(
  options: NewAccountsOptions,
  languages: ConsoleLanguageOption[],
  canAddTopLevel: boolean,
  editing: AccountDetail | undefined,
): Section[] {
  /** What a field starts with, which is only said of a new account. */
  const startsAs = (text: string) => (editing ? "" : ` ${text}`);
  const activeHelp = gettext(
    "While an account is inactive, the Providers that it owns answer no prompts. Its users can still sign in.",
  );
  const superuserOnly = gettext("Only a superuser can change it.");
  const countries = namedChoices(options.countries, "region");
  const languageChoices = languages.map(({ code, name }) => ({ value: code, label: name }));
  return [
    {
      heading: gettext("Account"),
      fields: [
        {
          name: "companyName",
          label: gettext("Company name"),
          help: gettext("Required. An account can be any group of people: a company, a department, a class or a team."),
        },
        {
          name: "accountNumber",
          label: gettext("Account number"),
          placeholder: gettext("Automatic"),
          help: editing
            ? gettext("Identifies the account, and can't be changed.")
            : gettext(
                "Identifies the account, e.g. 1234-5678-9012, and can't be changed later. Leave it empty to get a new one.",
              ),
        },
        {
          name: "isActive",
          label: gettext("Active"),
          help: editing && !canAddTopLevel ? `${activeHelp} ${superuserOnly}` : activeHelp,
        },
      ],
    },
    {
      heading: gettext("Organization and sharing"),
      help: gettext("These decide which accounts can use each other's resources."),
      hasSharingMap: true,
      fields: [
        {
          name: "parent",
          label: gettext("Parent account"),
          placeholder: parentPlaceholder(canAddTopLevel, editing),
          help: parentHelp(canAddTopLevel, editing),
        },
        {
          name: "shareScope",
          label: gettext("Share resources with"),
          help: gettext(
            "Who else can use everything that this account owns, e.g. its LLM Clients, Plugins and Connections. They can use it, but not change it. For example, an IT department shares with every account under its company. Choose Nobody else to keep it private.",
          ),
        },
        {
          name: "useSharedResources",
          label: gettext("Can use resources shared by other accounts"),
          help: gettext(
            "Whether this account, and every account under it, can use what other accounts share with them. When it is off, they can still use their own resources, what they share with one another, and those of the Smarter account. Only staff of an account above this one, or a superuser, can change it later.",
          ),
        },
      ],
    },
    {
      heading: gettext("Regional settings"),
      help: gettext(
        "For your records: they appear in the account's reports and manifest. They don't change the language of the console or of emails, the times in reports, or the currency that costs are in.",
      ),
      fields: [
        {
          name: "country",
          label: gettext("Country"),
          choices: countries,
          help: standardHelp(
            // Translators: standard is the name of a standard, e.g. ISO 3166.
            gettext("Where the account is, as an %(standard)s country code.") +
              startsAs(gettext("It starts as your browser's.")),
            "ISO 3166",
            "https://www.iso.org/iso-3166-country-codes.html",
          ),
        },
        {
          name: "language",
          label: gettext("Language"),
          choices: languageChoices,
          help: standardHelp(
            gettext(
              "The account's main language, as an IETF %(standard)s language tag, e.g. fr for French. Each user's own language is chosen when you add them.",
            ),
            "BCP 47",
            "https://www.rfc-editor.org/info/bcp47",
          ),
        },
        {
          name: "timezone",
          label: gettext("Time zone"),
          help: standardHelp(
            gettext(
              "The account's time zone, as the %(standard)s names it: the region and its nearest listed city, e.g. America/Vancouver. Type part of it, and choose one of the suggestions.",
            ) + startsAs(gettext("It starts as the time zone of Smarter's servers.")),
            "IANA Time Zone Database",
            "https://www.iana.org/time-zones",
          ),
        },
        {
          name: "currency",
          label: gettext("Currency"),
          help: standardHelp(
            gettext(
              "The account's currency, as an %(standard)s currency code, e.g. CAD for the Canadian dollar. Type part of its code or name, and choose one of the suggestions.",
            ) + startsAs(gettext("It starts as the currency of your browser's country.")),
            "ISO 4217",
            "https://www.iso.org/iso-4217-currency-codes.html",
          ),
        },
      ],
    },
    {
      heading: gettext("Contact details"),
      help: gettext("All optional."),
      fields: [
        { name: "phoneNumber", label: gettext("Phone number") },
        { name: "address1", label: gettext("Address line 1") },
        { name: "address2", label: gettext("Address line 2") },
        { name: "city", label: gettext("City") },
        {
          name: "state",
          label: gettext("State or region"),
          help: standardHelp(
            gettext(
              "Type part of its name or code, e.g. BC, and choose one of the suggestions, which are the %(standard)s regions of the country that you chose above. You can also enter another.",
            ),
            "ISO 3166-2",
            "https://www.iso.org/iso-3166-country-codes.html",
          ),
        },
        { name: "postalCode", label: gettext("Postal code") },
      ],
    },
  ];
}

interface ChoiceProps extends Omit<ComponentProps<"select">, "onChange"> {
  value: string;
  choices: Audience[];
  onChange: (value: string) => void;
}

function Choice({ value, choices, onChange, ...selectProps }: ChoiceProps) {
  return (
    <select
      {...selectProps}
      className="form-select form-select-sm"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {/* a file may have a value that isn't a choice. The api says what is wrong with it. */}
      {!choices.some((choice) => choice.value === value) && <option value={value}>{value}</option>}
      {choices.map((choice) => (
        <option key={choice.value} value={choice.value}>
          {choice.label}
        </option>
      ))}
    </select>
  );
}

interface ParentBoxProps extends Omit<ComponentProps<typeof AccountPicker>, "shown" | "purpose"> {
  /** The row's parent: an account's number, or what is typed so far, which the api refuses. */
  value: string;
}

function ParentBox({ value, ...pickerProps }: ParentBoxProps) {
  const parent = useParentAccount(value);
  return <AccountPicker {...pickerProps} shown={parent ? accountLabel(parent) : value} purpose="parent" />;
}

interface ShareChoiceProps extends Omit<ChoiceProps, "choices"> {
  /** The row's parent. */
  parent: string;
  options: NewAccountsOptions;
  /** What to call the account's own choice, if the user couldn't make it themselves, or empty. */
  unchangedLabel: string;
}

function ShareChoice({ parent, options, unchangedLabel, ...choiceProps }: ShareChoiceProps) {
  const parentAccount = useParentAccount(parent);
  const choices = shareAudiences(parentAccount, options);
  if (unchangedLabel) choices.push({ value: SHARE_UNCHANGED, label: unchangedLabel });
  return <Choice {...choiceProps} choices={choices} />;
}

interface RegionBoxProps extends Omit<ComponentProps<typeof SuggestionBox>, "suggestions" | "error"> {
  /** The row's country, or empty for none. */
  country: string;
}

/** A text box that suggests the regions of a country, in the browser's own autocomplete list. It takes any text. */
function RegionBox({ country, ...boxProps }: RegionBoxProps) {
  // without suggestions, e.g. because the request failed, it is an ordinary text box.
  const { data } = useQuery({ ...regionsQuery(country), enabled: country !== "" });
  const regions = [...(data?.regions ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  // the browser searches the label too, so that a code finds its region.
  const suggestions = regions.map(({ code, name }) => ({ value: name, label: `${name} (${code})` }));
  return <SuggestionBox {...boxProps} className="form-control form-control-sm" suggestions={suggestions} />;
}

interface AccountFormProps {
  rows: NewAccountRow[];
  options: NewAccountsOptions;
  /** The console's languages. */
  languages: ConsoleLanguageOption[];
  /** The account that the form changes, as the api has it, or undefined for new ones. */
  editing?: AccountDetail;
  /** Whether the user may leave an account without a parent, whose owner is billed. Only a superuser may. */
  canAddTopLevel: boolean;
  /** Whether accounts are being checked or created, so that none may change. */
  busy: boolean;
  onChange: (id: string, values: Partial<NewAccount>) => void;
  /** Removes a new account's column. */
  onRemove?: (id: string) => void;
  /** Called with the cells of a spreadsheet that were pasted, as new accounts. */
  onPasteCells?: (text: string) => void;
}

export function AccountForm(props: AccountFormProps) {
  const { rows, options, languages, editing, canAddTopLevel, busy, onChange, onRemove, onPasteCells } = props;
  const formSections = useMemo(
    () => sections(options, languages, canAddTopLevel, editing),
    [options, languages, canAddTopLevel, editing],
  );
  // the suggestions of the boxes that aren't menus: each is a code, and its text is searched too.
  const suggestions: Record<string, Audience[]> = useMemo(
    () => ({
      // e.g. America/New York.
      timezone: options.timezones.map((name) => ({ value: name, label: name.replaceAll("_", " ") })),
      // e.g. Canadian Dollar (CAD).
      currency: namedChoices(options.currencies, "currency"),
    }),
    [options],
  );
  const formId = useId();
  const queryClient = useQueryClient();

  function changeCountry(row: NewAccountRow, country: string) {
    const values: Partial<NewAccount> = { country };
    // a region of the old country isn't one of the new country. Text that was never a suggestion is kept.
    const old = queryClient.getQueryData<Regions>(regionsQuery(row.country).queryKey);
    if (old?.regions.some((region) => region.name === row.state)) values.state = "";
    onChange(row.id, values);
  }

  function changeParent(row: NewAccountRow, text: string, account: AdministeredAccount | null) {
    const values: Partial<NewAccount> = { parent: account?.accountNumber ?? text };
    // another parent has other accounts above it, so what was chosen may not be possible any more.
    if (!shareAudiences(account, options).some((audience) => audience.value === row.shareScope)) {
      values.shareScope = "";
    }
    onChange(row.id, values);
  }

  function control(field: Section["fields"][number], row: NewAccountRow, controlProps: ControlProps): ReactNode {
    const created = row.result?.status === "created";
    const common = {
      ...controlProps,
      disabled: busy || created || Boolean(editing?.lockedFields.includes(field.name)),
    };
    const name = field.name;
    if (isSwitchField(name)) {
      return <Switch {...common} checked={row[name]} onChange={(checked) => onChange(row.id, { [name]: checked })} />;
    }
    // what is left is text, which the type of the field's other properties doesn't say.
    const { placeholder, choices } = field as Field;
    const value = name === "accountNumber" && created ? (row.result?.accountNumber ?? "") : row[name];
    const changeValue = (changed: string) => onChange(row.id, { [name]: changed });
    if (name === "parent") {
      return (
        <ParentBox
          {...common}
          className="form-control form-control-sm"
          placeholder={placeholder}
          value={value}
          onChange={(text, account) => changeParent(row, text, account)}
        />
      );
    }
    if (name === "shareScope") {
      return (
        <ShareChoice
          {...common}
          value={value}
          parent={row.parent}
          options={options}
          unchangedLabel={editing?.shareScopeLabel ?? ""}
          onChange={changeValue}
        />
      );
    }
    if (name === "state") {
      // a file may have a country that isn't a code.
      const country = options.countries.includes(row.country) ? row.country : "";
      return <RegionBox {...common} country={country} value={value} onChange={changeValue} />;
    }
    if (name in suggestions) {
      return (
        <input
          {...common}
          className="form-control form-control-sm"
          type="search"
          list={`${formId}-${name}`}
          autoComplete="off"
          value={value}
          // so that typing replaces the value, for which the browser would suggest nothing else.
          onFocus={(event) => event.target.select()}
          onChange={(event) => changeValue(event.target.value)}
        />
      );
    }
    if (!choices) {
      return (
        <input
          {...common}
          className="form-control form-control-sm"
          type="text"
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(event) => changeValue(event.target.value)}
        />
      );
    }
    const change = name === "country" ? (country: string) => changeCountry(row, country) : changeValue;
    return <Choice {...common} value={value} choices={choices} onChange={change} />;
  }

  function result({ result }: NewAccountRow): ReactNode {
    if (!result) return null;
    return (
      <>
        <ResultBadge {...resultBadge(result.status)} message={result.message} />
        {result.status === "created" && (
          <Link className="ms-3" to={`${ADD_USERS_PATH}?${ACCOUNT_PARAMETER}=${result.accountNumber}`}>
            {gettext("Add its users")}
          </Link>
        )}
      </>
    );
  }

  const entrySections = formSections.map((section) => ({
    ...section,
    fields: section.fields.map((field) => ({
      ...field,
      control: (row: NewAccountRow, controlProps: ControlProps) => control(field, row, controlProps),
    })),
    footer: section.hasSharingMap
      ? (row: NewAccountRow) => <SharingMap account={row} saved={editing?.account} />
      : undefined,
  }));

  return (
    <>
      {Object.entries(suggestions).map(([name, choices]) => (
        <datalist key={name} id={`${formId}-${name}`}>
          {choices.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </datalist>
      ))}
      <EntryForm
        rows={rows}
        sections={entrySections}
        busy={busy}
        texts={TEXTS}
        result={result}
        isRefused={(row) => row.result?.status === "refused"}
        onRemove={onRemove}
        onPasteCells={onPasteCells}
      />
    </>
  );
}
