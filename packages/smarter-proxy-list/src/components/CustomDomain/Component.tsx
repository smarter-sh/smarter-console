/**
 * CustomDomain React Component
 *
 * The Custom domain field of a Proxy's Details: the CustomDomain on which the Proxy is served too, at
 * "<its name>.<domain>". Its owner chooses one of their account's CustomDomains, or none, and saves. A Proxy that the
 * user doesn't own, e.g. a built-in one, shows its domain, and says to clone it to give it one.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - proxy (Proxy): The Proxy.
 * - onRequery (function): Reloads the list, after the domain changes, so that the Proxy's URLs follow.
 *
 * Usage:
 * <CustomDomain sessionContext={sessionContext} proxy={proxy} onRequery={onRequery} />
 */
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { gettext, interpolate, useSmarterQueryClient } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import type { Proxy } from "../../lib/Types";

import { fetchCustomDomainChoices, PROXY_CUSTOM_DOMAIN_QUERY_KEY, saveCustomDomain } from "./api";
import type { CustomDomainChoice } from "./api";

/** The select's value for no custom domain. */
const NONE = "";

interface CustomDomainProps {
  sessionContext: SessionContext;
  proxy: Proxy;
  onRequery: () => void;
}

/** An option's text, e.g. "llm_example (llm.example.com)", and whether it is verified yet. */
function choiceLabel(choice: CustomDomainChoice): string {
  if (choice.verified) {
    return interpolate(gettext("%(name)s (%(domainName)s)"), { name: choice.name, domainName: choice.domainName });
  }
  return interpolate(gettext("%(name)s (%(domainName)s, not verified)"), {
    name: choice.name,
    domainName: choice.domainName,
  });
}

export default function CustomDomain({ sessionContext, proxy, onRequery }: CustomDomainProps) {
  const selectId = useId();
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [PROXY_CUSTOM_DOMAIN_QUERY_KEY, proxy.id],
      queryFn: ({ signal }) => fetchCustomDomainChoices(sessionContext, proxy.id, signal),
    },
    queryClient,
  );
  const [savedId, setSavedId] = useState<number | null>(proxy.customDomain);
  const [chosen, setChosen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  if (query.isPending) return <span className="text-muted">{gettext("Loading…")}</span>;
  if (query.isError) return <span className="text-danger">{query.error.message}</span>;

  const { canChange, customDomains } = query.data;
  const saved = customDomains.find((choice) => choice.id === savedId) ?? null;
  const savedName = saved ? saved.name : NONE;
  const selectedName = chosen ?? savedName;
  const selected = customDomains.find((choice) => choice.name === selectedName) ?? null;

  if (!canChange) {
    return (
      <div>
        <span>{saved ? choiceLabel(saved) : gettext("None")}</span>
        <div className="form-text">{gettext("This Proxy isn't yours: clone it to give it a custom domain.")}</div>
      </div>
    );
  }

  if (!customDomains.length && !savedId) {
    return (
      <div className="d-flex flex-wrap gap-3 align-items-center">
        <a href="/customdomain/" className="btn btn-sm btn-primary">
          <i className="ki-outline ki-plus fs-5" aria-hidden="true"></i>
          {gettext("Add a custom domain")}
        </a>
        <span className="text-muted">
          {gettext("Serve this Proxy on a domain of your own, e.g. openai.llm.example.com.")}
        </span>
      </div>
    );
  }

  async function save() {
    setSaving(true);
    setMessage("");
    setErrorMessage("");
    try {
      const updated = await saveCustomDomain(sessionContext, proxy.id, selectedName || null);
      setSavedId(updated.customDomain);
      setChosen(null);
      setMessage(gettext("Saved."));
      onRequery();
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="d-flex gap-2 align-items-center">
        <label htmlFor={selectId} className="visually-hidden">
          {gettext("Custom domain")}
        </label>
        <select
          id={selectId}
          className="form-select form-select-sm w-auto"
          value={selectedName}
          onChange={(event) => setChosen(event.target.value)}
          disabled={saving}
        >
          <option value={NONE}>{gettext("None")}</option>
          {customDomains.map((choice) => (
            <option key={choice.id} value={choice.name}>
              {choiceLabel(choice)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => void save()}
          disabled={saving || selectedName === savedName}
        >
          {saving ? gettext("Saving…") : gettext("Save")}
        </button>
      </div>
      {selected && !selected.verified && (
        <div className="form-text">
          {gettext("The Proxy is served on its custom host once this domain is verified.")}
        </div>
      )}
      {message && <div className="form-text text-success">{message}</div>}
      {errorMessage && <div className="form-text text-danger">{errorMessage}</div>}
    </div>
  );
}
