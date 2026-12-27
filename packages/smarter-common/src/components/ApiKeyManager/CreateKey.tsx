/**
 * Issuing a Smarter API key: a button that opens the form, and the dialog that shows the new key's secret token once.
 *
 * The form has every field that a key's metadata has: its name, description, tags, annotations, the networks it may be
 * used from, and its expiry, which is never, a number of days, or the last day on which the key works. A key that the form issues is scoped to
 * resourceScope, when it is given, and else may call the whole Smarter api.
 *
 * Exports:
 * - CreateApiKeyButton: the button, the form and the token dialog.
 * - parseTags, parseAnnotations, parseNetworks: the form's tags, annotations and networks, as the api takes them.
 * - NetworksField: the field of a key's networks, which the key's card uses too.
 *
 * Usage:
 * <CreateApiKeyButton sessionContext={sessionContext} resourceScope={proxy.recordLocator} onCreated={reload} />
 */
import { useId, useState, type FormEvent } from "react";

import { gettext, interpolate, ngettext } from "../../lib/i18n";
import { Modal } from "../../lib/modalDialogue";
import type { SessionContext } from "../../lib/Types";
import type { ApiKeyCreated, ApiKeyCreateRequest } from "../../contract.gen";
import CopyButton from "../CopyButton/Component";

import { createApiKey } from "./api";

/** The expiries that the form offers, in days: null for never, or "date" for the last day that the user picks. */
const EXPIRIES: (number | null | "date")[] = [null, 7, 30, 90, 365, "date"];

/** The value of the expiry menu's option for a last day. */
const ON_A_DATE = "date";

/** An expiry's name, e.g. "30 days". */
function expiryLabel(days: number | null | "date"): string {
  if (days === null) return gettext("Never");
  if (days === ON_A_DATE) return gettext("On a date…");
  return interpolate(ngettext("%(count)s day", "%(count)s days", days), { count: days });
}

/**
 * The tags that the form's tags field holds: separated by commas, without blanks and repeats.
 *
 * :param text: The field's text, e.g. "team-data, notebook".
 * :returns: The tags.
 */
export function parseTags(text: string): string[] {
  const tags: string[] = [];
  for (const part of text.split(",")) {
    const tag = part.trim();
    if (tag && !tags.includes(tag)) tags.push(tag);
  }
  return tags;
}

/**
 * The annotations that the form's annotations field holds: one "key=value" per line.
 *
 * :param text: The field's text, e.g. "acme.com/team=data".
 * :returns: The annotations, and the lines that aren't "key=value", which the form reports.
 */
export function parseAnnotations(text: string): { annotations: Record<string, string>; invalid: string[] } {
  const annotations: Record<string, string> = {};
  const invalid: string[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const separator = trimmed.indexOf("=");
    if (separator <= 0) {
      invalid.push(trimmed);
      continue;
    }
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    annotations[key] = value;
  }
  return { annotations, invalid };
}

/**
 * The networks that a networks field holds: CIDR ranges, separated by commas, spaces or lines, without repeats. The
 * api checks them, and answers which one isn't a network.
 *
 * :param text: The field's text, e.g. "203.0.113.0/24, 2001:db8::/32".
 * :returns: The networks.
 */
export function parseNetworks(text: string): string[] {
  const networks: string[] = [];
  for (const part of text.split(/[\s,]+/)) {
    if (part && !networks.includes(part)) networks.push(part);
  }
  return networks;
}

/** The field of a key's networks, with its label and hint. */
export function NetworksField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const fieldId = useId();
  const hintId = useId();
  return (
    <>
      <label htmlFor={fieldId} className="form-label">
        {gettext("Allowed networks")}
      </label>
      <textarea
        id={fieldId}
        className="form-control font-monospace"
        rows={2}
        value={value}
        aria-describedby={hintId}
        placeholder={gettext("e.g. 203.0.113.0/24, 2001:db8::/32")}
        onChange={(event) => onChange(event.target.value)}
      />
      <div id={hintId} className="form-text">
        {gettext(
          "The CIDR ranges that the key may be used from, separated by commas or lines. Empty for anywhere. A request from any other address is refused.",
        )}
      </div>
    </>
  );
}

/** Tomorrow, as an ISO date: the earliest last day that the form offers. */
function tomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** The form that issues a key. */
function CreateKeyDialog({
  busy,
  error,
  onCreate,
  onCancel,
}: {
  busy: boolean;
  error: string;
  onCreate: (request: Omit<ApiKeyCreateRequest, "resourceScope">) => void;
  onCancel: () => void;
}) {
  const nameId = useId();
  const descriptionId = useId();
  const tagsId = useId();
  const annotationsId = useId();
  const expiryId = useId();
  const lastDayId = useId();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [annotations, setAnnotations] = useState("");
  const [networks, setNetworks] = useState("");
  const [expiry, setExpiry] = useState<number | null | "date">(null);
  const [lastDay, setLastDay] = useState("");
  const [formError, setFormError] = useState("");

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!name.trim() || busy) return;
    const parsed = parseAnnotations(annotations);
    if (parsed.invalid.length) {
      setFormError(
        interpolate(gettext("Write each annotation as key=value, one per line: %(lines)s"), {
          lines: parsed.invalid.join(", "),
        }),
      );
      return;
    }
    if (expiry === ON_A_DATE && !lastDay) {
      setFormError(gettext("Pick the last day on which the key works."));
      return;
    }
    setFormError("");
    onCreate({
      name: name.trim(),
      description: description.trim(),
      tags: parseTags(tags),
      annotations: parsed.annotations,
      allowedNetworks: parseNetworks(networks),
      expiresInDays: typeof expiry === "number" ? expiry : null,
      expiresOn: expiry === ON_A_DATE ? lastDay : null,
    });
  };

  const shownError = formError || error;
  return (
    <Modal show title={gettext("Create an API key")} onOk={() => submit()} onCancel={onCancel}>
      <form className="smarter-apikey-form" onSubmit={submit}>
        <label htmlFor={nameId} className="form-label required">
          {gettext("Name")}
        </label>
        <input
          id={nameId}
          className="form-control"
          value={name}
          maxLength={255}
          // the dialog opens to write the key's name.
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          onChange={(event) => setName(event.target.value)}
        />
        <label htmlFor={descriptionId} className="form-label">
          {gettext("Description")}
        </label>
        <input
          id={descriptionId}
          className="form-control"
          value={description}
          placeholder={gettext("What or who uses it")}
          onChange={(event) => setDescription(event.target.value)}
        />
        <label htmlFor={tagsId} className="form-label">
          {gettext("Tags")}
        </label>
        <input
          id={tagsId}
          className="form-control"
          value={tags}
          placeholder={gettext("Separated by commas, e.g. team-data, notebook")}
          onChange={(event) => setTags(event.target.value)}
        />
        <label htmlFor={annotationsId} className="form-label">
          {gettext("Annotations")}
        </label>
        <textarea
          id={annotationsId}
          className="form-control font-monospace"
          rows={3}
          value={annotations}
          placeholder={gettext("One key=value per line, e.g. acme.com/cost-center=4410")}
          onChange={(event) => setAnnotations(event.target.value)}
        />
        <NetworksField value={networks} onChange={setNetworks} />
        <label htmlFor={expiryId} className="form-label">
          {gettext("Expires")}
        </label>
        <select
          id={expiryId}
          className="form-select"
          value={expiry === null ? "" : String(expiry)}
          onChange={(event) => {
            const value = event.target.value;
            if (!value) setExpiry(null);
            else if (value === ON_A_DATE) setExpiry(ON_A_DATE);
            else setExpiry(Number(value));
          }}
        >
          {EXPIRIES.map((days) => (
            <option key={days ?? "never"} value={days === null ? "" : String(days)}>
              {days === null || days === ON_A_DATE
                ? expiryLabel(days)
                : interpolate(gettext("After %(days)s"), { days: expiryLabel(days) })}
            </option>
          ))}
        </select>
        {expiry === ON_A_DATE && (
          <>
            <label htmlFor={lastDayId} className="form-label">
              {gettext("Last day on which the key works (UTC)")}
            </label>
            <input
              id={lastDayId}
              type="date"
              className="form-control"
              min={tomorrow()}
              value={lastDay}
              onChange={(event) => setLastDay(event.target.value)}
            />
          </>
        )}
        {shownError && (
          <div className="alert alert-danger mt-4 mb-0" role="alert">
            {shownError}
          </div>
        )}
      </form>
    </Modal>
  );
}

/** What NewKeyDialog shows of a new key: an issued key's ApiKeyCreated has it, and so does a clone's name and token. */
export interface NewKey {
  apiKey: Pick<ApiKeyCreated["apiKey"], "name">;
  token: string;
}

/** A new key's secret token, shown once: that of a key that was issued, or cloned. */
export function NewKeyDialog({
  created,
  quickStart,
  onClose,
}: {
  created: NewKey;
  quickStart?: (token: string) => string;
  onClose: () => void;
}) {
  const snippet = quickStart ? quickStart(created.token) : "";
  return (
    <Modal show title={interpolate(gettext("Your new key: %(name)s"), { name: created.apiKey.name })} onClose={onClose}>
      <div className="alert alert-warning d-flex gap-3" role="alert">
        <i className="ki-outline ki-information-5 fs-2" aria-hidden="true" />
        <span>
          {gettext(
            "Copy the key now and keep it somewhere safe. Smarter keeps only its digest, so it can never show it again.",
          )}
        </span>
      </div>
      <div className="smarter-apikey-token">
        <code>{created.token}</code>
        <CopyButton text={created.token} label={gettext("Copy the key")} />
      </div>
      {snippet && (
        <>
          <p className="smarter-apikey-muted mt-5 mb-2">{gettext("Try it:")}</p>
          <div className="smarter-apikey-snippet">
            <pre>
              <code>{snippet}</code>
            </pre>
            <CopyButton text={snippet} label={gettext("Copy the example")} />
          </div>
        </>
      )}
    </Modal>
  );
}

export interface CreateApiKeyButtonProps {
  sessionContext: SessionContext;
  /** The record locator of the one resource that the new key may call, or empty for the whole api. */
  resourceScope?: string;
  /** A snippet that uses the new key's token. */
  quickStart?: (token: string) => string;
  /** Called after a key is issued, e.g. to reload a list of keys. */
  onCreated?: (created: ApiKeyCreated) => void | Promise<void>;
  /** Disables the button, e.g. while another change runs. */
  disabled?: boolean;
  className?: string;
}

/** A button that issues a key: it opens the form, and then shows the new key's token once. */
export function CreateApiKeyButton({
  sessionContext,
  resourceScope = "",
  quickStart,
  onCreated,
  disabled = false,
  className = "btn btn-sm btn-primary",
}: CreateApiKeyButtonProps) {
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<ApiKeyCreated | null>(null);

  const create = async (request: Omit<ApiKeyCreateRequest, "resourceScope">) => {
    setBusy(true);
    setError("");
    try {
      const answer = await createApiKey(sessionContext, { ...request, resourceScope });
      setCreating(false);
      setCreated(answer);
      await onCreated?.(answer);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled || busy}
        onClick={() => {
          setError("");
          setCreating(true);
        }}
      >
        <i className="ki-outline ki-plus fs-4" aria-hidden="true" />
        {gettext("Create key")}
      </button>
      {creating && (
        <CreateKeyDialog
          busy={busy}
          error={error}
          onCreate={(request) => void create(request)}
          onCancel={() => setCreating(false)}
        />
      )}
      {created && <NewKeyDialog created={created} quickStart={quickStart} onClose={() => setCreated(null)} />}
    </>
  );
}

export default CreateApiKeyButton;
