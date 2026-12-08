/**
 * ApiKeyManager
 *
 * Issues, browses and governs Smarter API keys: a Proxy's API Keys tab, and an API key's Usage & Budgets tab. It
 * calls the key manager's api (see api.ts), whose answers are the contract's types (src/contract.gen.ts).
 *
 * - A summary of the keys: how many are active, and their requests, tokens and spending over the last 30 days.
 * - A card for each key: its name, status, prefix, owner and dates, a chart of its tokens per day, its usage, and
 *   the budgets attached to it, each with a bar of what the key has spent against it, red when the budget blocks
 *   the key. A user who may manage the key attaches and detaches budgets, revokes or activates it, and deletes it.
 * - Issuing a key: a name, a description and an optional expiry, then the key's secret token, shown once, with a
 *   button that copies it and, when the caller gives one, a snippet that uses it.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - filter (ApiKeyFilter): The keys to show: those scoped to one resource ({ scope }), or one key ({ keyId }). A
 *   key issued here is scoped to filter.scope.
 * - allowCreate (boolean): Whether to offer issuing a key, when the user may. Default true.
 * - quickStart (function): A snippet that uses a new key's token, e.g. the provider SDK's call through a Proxy.
 * - emptyText (string): What to say when there are no keys.
 *
 * Usage:
 * <ApiKeyManager sessionContext={sessionContext} filter={{ scope: proxy.recordLocator }} quickStart={snippet} />
 */
import { useQuery } from "@tanstack/react-query";
import { useId, useState, type FormEvent } from "react";

import { formatDateTime } from "../../lib/formatDateTime";
import { gettext, interpolate, ngettext } from "../../lib/i18n";
import { Modal } from "../../lib/modalDialogue";
import { useSmarterQueryClient } from "../../lib/query";
import type { SessionContext } from "../../lib/Types";
import type { ApiKeyBudget, ApiKeyBudgetOption, ApiKeyCreated, ApiKeyItem, ApiKeyUsageDay } from "../../contract.gen";
import CopyButton from "../CopyButton/Component";

import {
  attachBudget,
  createApiKey,
  deleteApiKey,
  detachBudget,
  fetchApiKeys,
  setApiKeyActive,
  type ApiKeyFilter,
} from "./api";
import { budgetPercent, budgetTone, formatBudgetAmount, formatCost, formatCount, formatPeriod, totals } from "./format";
import "./styles.css";

export interface ApiKeyManagerProps {
  sessionContext: SessionContext;
  filter: ApiKeyFilter;
  allowCreate?: boolean;
  quickStart?: (token: string) => string;
  emptyText?: string;
}

/** The first key of every key manager query, e.g. to mark them stale after a change. */
export const API_KEYS_QUERY_KEY = "smarter-api-keys";

/** The expiries that a new key may have, in days, or null for never. */
const EXPIRIES: (number | null)[] = [null, 7, 30, 90, 365];

/** An expiry's name, e.g. "30 days". */
function expiryLabel(days: number | null): string {
  if (days === null) return gettext("Never");
  return interpolate(ngettext("%(count)s day", "%(count)s days", days), { count: days });
}

/** A number of the summary, named by its label. */
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="smarter-apikeys-stat" role="group" aria-label={label}>
      <span className="smarter-apikeys-stat-value">{value}</span>
      <span className="smarter-apikeys-stat-label" aria-hidden="true">
        {label}
      </span>
    </div>
  );
}

/** A key's status, as a pill. */
function StatusPill({ status }: { status: ApiKeyItem["status"] }) {
  const pills: Record<ApiKeyItem["status"], { label: string; className: string }> = {
    active: { label: gettext("Active"), className: "badge-light-success" },
    revoked: { label: gettext("Revoked"), className: "badge-light-danger" },
    expired: { label: gettext("Expired"), className: "badge-light-warning" },
  };
  const pill = pills[status];
  return <span className={`badge ${pill.className} fw-semibold`}>{pill.label}</span>;
}

/** A key's tokens per day, as a bar chart, oldest first. */
export function UsageSparkline({ days }: { days: ApiKeyUsageDay[] }) {
  const width = 150;
  const height = 32;
  let most = 0;
  for (const day of days) most = Math.max(most, day.totalTokens);
  const slot = days.length ? width / days.length : width;
  const label = interpolate(gettext("Tokens per day, over the last %(count)s days"), { count: days.length });
  return (
    <svg className="smarter-apikey-sparkline" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {days.map((day, index) => {
        const barHeight = most ? Math.max(1, (day.totalTokens / most) * height) : 1;
        const used = day.totalTokens > 0;
        return (
          <rect
            key={day.day}
            x={index * slot + 0.5}
            y={height - barHeight}
            width={Math.max(1, slot - 1.5)}
            height={barHeight}
            rx={1}
            className={used ? "smarter-apikey-sparkline-bar" : "smarter-apikey-sparkline-idle"}
          >
            <title>
              {interpolate(gettext("%(day)s: %(tokens)s tokens, %(cost)s"), {
                day: day.day,
                tokens: formatCount(day.totalTokens),
                cost: formatCost(day.cost),
              })}
            </title>
          </rect>
        );
      })}
    </svg>
  );
}

/** A budget attached to a key, with a bar of what the key has spent against it. */
function BudgetBar({
  budget,
  canManage,
  busy,
  onDetach,
}: {
  budget: ApiKeyBudget;
  canManage: boolean;
  busy: boolean;
  onDetach: () => void;
}) {
  const percent = budgetPercent(budget);
  const tone = budgetTone(budget);
  const periodic = budget.periodicLimit > 0;
  const actual = periodic ? budget.periodicActual : budget.absoluteActual;
  const limit = periodic ? budget.periodicLimit : budget.absoluteLimit;
  let spent = formatBudgetAmount(budget, actual);
  if (limit > 0) {
    spent = interpolate(gettext("%(actual)s of %(limit)s"), {
      actual: formatBudgetAmount(budget, actual),
      limit: formatBudgetAmount(budget, limit),
    });
  }
  if (periodic) spent = `${spent} ${formatPeriod(budget.period)}`;
  return (
    <li className="smarter-apikey-budget">
      <div className="smarter-apikey-budget-head">
        <span className="fw-semibold">{budget.name}</span>
        {budget.isLocked && (
          <span className="badge badge-light-danger fw-semibold">
            {budget.action === "block" ? gettext("Blocking") : gettext("Over budget")}
          </span>
        )}
        <span className="smarter-apikey-muted ms-auto">{spent}</span>
        {canManage && (
          <button
            type="button"
            className="btn btn-sm btn-icon btn-light smarter-apikey-detach"
            aria-label={interpolate(gettext("Detach the budget %(name)s"), { name: budget.name })}
            disabled={busy}
            onClick={onDetach}
          >
            <i className="ki-outline ki-cross fs-6" aria-hidden="true" />
          </button>
        )}
      </div>
      {percent !== null && (
        <div
          className="smarter-apikey-meter"
          role="meter"
          aria-label={budget.name}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
        >
          <div className={`smarter-apikey-meter-fill bg-${tone}`} style={{ width: `${percent}%` }} />
        </div>
      )}
    </li>
  );
}

/** The budgets that may still be attached to a key, as a menu that attaches the one chosen. */
function AttachBudget({
  options,
  busy,
  onAttach,
}: {
  options: ApiKeyBudgetOption[];
  busy: boolean;
  onAttach: (budgetId: number) => void;
}) {
  if (!options.length) return null;
  return (
    <select
      className="form-select form-select-sm smarter-apikey-attach"
      aria-label={gettext("Attach a budget")}
      value=""
      disabled={busy}
      onChange={(event) => {
        const budgetId = Number(event.target.value);
        if (budgetId) onAttach(budgetId);
      }}
    >
      <option value="">{gettext("Attach a budget…")}</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}

/** A key's card. */
function ApiKeyCard({
  apiKey,
  budgetOptions,
  busy,
  onActive,
  onDelete,
  onAttach,
  onDetach,
}: {
  apiKey: ApiKeyItem;
  budgetOptions: ApiKeyBudgetOption[];
  busy: boolean;
  onActive: (isActive: boolean) => void;
  onDelete: () => void;
  onAttach: (budgetId: number) => void;
  onDetach: (budgetId: number) => void;
}) {
  const attached = new Set(apiKey.budgets.map((budget) => budget.id));
  const attachable = budgetOptions.filter((option) => !attached.has(option.id));
  const usage = apiKey.usage;
  const lastUsed = apiKey.lastUsedAt
    ? formatDateTime(apiKey.lastUsedAt, "relative", new Date().toISOString())
    : gettext("Never");
  const expires = apiKey.expiresAt ? formatDateTime(apiKey.expiresAt, "date") : gettext("Never");
  const created = apiKey.createdAt ? formatDateTime(apiKey.createdAt, "date") : "—";
  return (
    <article className={`smarter-apikey ${apiKey.status === "active" ? "" : "smarter-apikey-inactive"}`}>
      <header className="smarter-apikey-header">
        <div className="smarter-apikey-title">
          <i className="ki-outline ki-key fs-3 text-primary" aria-hidden="true" />
          <h3 className="smarter-apikey-name">{apiKey.name}</h3>
          <StatusPill status={apiKey.status} />
          <code className="smarter-apikey-prefix" title={gettext("The first characters of the key")}>
            {apiKey.prefix}…
          </code>
        </div>
        {apiKey.canManage && (
          <div className="smarter-apikey-actions">
            {apiKey.status === "revoked" ? (
              <button
                type="button"
                className="btn btn-sm btn-light-success"
                disabled={busy}
                onClick={() => onActive(true)}
              >
                {gettext("Activate")}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-light-warning"
                disabled={busy}
                onClick={() => onActive(false)}
              >
                {gettext("Revoke")}
              </button>
            )}
            <button type="button" className="btn btn-sm btn-light-danger" disabled={busy} onClick={onDelete}>
              {gettext("Delete")}
            </button>
          </div>
        )}
      </header>
      {apiKey.description && <p className="smarter-apikey-description">{apiKey.description}</p>}
      <dl className="smarter-apikey-facts">
        <div>
          <dt>{gettext("Owner")}</dt>
          <dd>{apiKey.owner}</dd>
        </div>
        <div>
          <dt>{gettext("Created")}</dt>
          <dd>{created}</dd>
        </div>
        <div>
          <dt>{gettext("Expires")}</dt>
          <dd>{expires}</dd>
        </div>
        <div>
          <dt>{gettext("Last used")}</dt>
          <dd>{lastUsed}</dd>
        </div>
      </dl>
      <div className="smarter-apikey-usage">
        <UsageSparkline days={usage.days} />
        <dl className="smarter-apikey-facts">
          <div>
            <dt>{gettext("Spend")}</dt>
            <dd>{formatCost(usage.cost)}</dd>
          </div>
          <div>
            <dt>{gettext("Tokens")}</dt>
            <dd
              title={interpolate(gettext("%(prompt)s prompt, %(completion)s completion"), {
                prompt: formatCount(usage.promptTokens),
                completion: formatCount(usage.completionTokens),
              })}
            >
              {formatCount(usage.totalTokens)}
            </dd>
          </div>
          <div>
            <dt>{gettext("Requests")}</dt>
            <dd>{formatCount(usage.requests)}</dd>
          </div>
        </dl>
      </div>
      <section className="smarter-apikey-budgets" aria-label={gettext("Budgets")}>
        {apiKey.budgets.length ? (
          <ul>
            {apiKey.budgets.map((budget) => (
              <BudgetBar
                key={budget.id}
                budget={budget}
                canManage={apiKey.canManage}
                busy={busy}
                onDetach={() => onDetach(budget.id)}
              />
            ))}
          </ul>
        ) : (
          <p className="smarter-apikey-muted mb-0">
            {gettext("No budget: the key's spending is limited only by its account's budgets.")}
          </p>
        )}
        {apiKey.canManage && <AttachBudget options={attachable} busy={busy} onAttach={onAttach} />}
      </section>
    </article>
  );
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
  onCreate: (name: string, description: string, expiresInDays: number | null) => void;
  onCancel: () => void;
}) {
  const nameId = useId();
  const descriptionId = useId();
  const expiryId = useId();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [expiry, setExpiry] = useState<number | null>(null);
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!name.trim() || busy) return;
    onCreate(name.trim(), description.trim(), expiry);
  };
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
        <label htmlFor={expiryId} className="form-label">
          {gettext("Expires after")}
        </label>
        <select
          id={expiryId}
          className="form-select"
          value={expiry === null ? "" : String(expiry)}
          onChange={(event) => setExpiry(event.target.value ? Number(event.target.value) : null)}
        >
          {EXPIRIES.map((days) => (
            <option key={days ?? "never"} value={days === null ? "" : String(days)}>
              {expiryLabel(days)}
            </option>
          ))}
        </select>
        {error && (
          <div className="alert alert-danger mt-4 mb-0" role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  );
}

/** A new key's secret token, shown once. */
function NewKeyDialog({
  created,
  quickStart,
  onClose,
}: {
  created: ApiKeyCreated;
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

export default function ApiKeyManager({
  sessionContext,
  filter,
  allowCreate = true,
  quickStart,
  emptyText,
}: ApiKeyManagerProps) {
  const queryClient = useSmarterQueryClient();
  const queryKey = [API_KEYS_QUERY_KEY, filter.scope ?? "", filter.keyId ?? ""];
  const query = useQuery(
    {
      queryKey,
      queryFn: ({ signal }) => fetchApiKeys(sessionContext, filter, signal),
    },
    queryClient,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [created, setCreated] = useState<ApiKeyCreated | null>(null);
  const [deleting, setDeleting] = useState<ApiKeyItem | null>(null);

  /** Runs a change, then reloads the keys, or shows why the change failed. */
  const change = async (action: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError("");
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: [API_KEYS_QUERY_KEY] });
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const create = async (name: string, description: string, expiresInDays: number | null) => {
    setBusy(true);
    setCreateError("");
    try {
      const answer = await createApiKey(sessionContext, {
        name,
        description,
        expiresInDays,
        resourceScope: filter.scope ?? "",
      });
      setCreating(false);
      setCreated(answer);
      await queryClient.invalidateQueries({ queryKey: [API_KEYS_QUERY_KEY] });
    } catch (caught) {
      setCreateError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  if (query.isPending) {
    return (
      <div className="smarter-apikeys" aria-busy="true">
        <p className="smarter-apikey-muted">{gettext("Loading the API keys…")}</p>
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="alert alert-danger" role="alert">
        {interpolate(gettext("The API keys could not be loaded: %(error)s"), { error: query.error.message })}
      </div>
    );
  }

  const list = query.data;
  const sum = totals(list.objects);
  const mayCreate = allowCreate && list.canCreate;
  const usageWindow = interpolate(ngettext("last %(count)s day", "last %(count)s days", list.usageDays), {
    count: list.usageDays,
  });
  return (
    <div className="smarter-apikeys">
      <div className="smarter-apikeys-summary">
        <Stat value={String(sum.active)} label={gettext("Active keys")} />
        <Stat value={formatCost(sum.cost)} label={interpolate(gettext("Spend, %(window)s"), { window: usageWindow })} />
        <Stat value={formatCount(sum.tokens)} label={gettext("Tokens")} />
        <Stat value={formatCount(sum.requests)} label={gettext("Requests")} />
        {mayCreate && (
          <button
            type="button"
            className="btn btn-sm btn-primary smarter-apikeys-create"
            disabled={busy}
            onClick={() => {
              setCreateError("");
              setCreating(true);
            }}
          >
            <i className="ki-outline ki-plus fs-4" aria-hidden="true" />
            {gettext("Create key")}
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {list.objects.length ? (
        list.objects.map((apiKey) => (
          <ApiKeyCard
            key={apiKey.keyId}
            apiKey={apiKey}
            budgetOptions={list.budgets}
            busy={busy}
            onActive={(isActive) => void change(() => setApiKeyActive(sessionContext, apiKey.keyId, isActive))}
            onDelete={() => setDeleting(apiKey)}
            onAttach={(budgetId) => void change(() => attachBudget(sessionContext, apiKey.keyId, budgetId))}
            onDetach={(budgetId) => void change(() => detachBudget(sessionContext, apiKey.keyId, budgetId))}
          />
        ))
      ) : (
        <div className="smarter-apikeys-empty">
          <i className="ki-outline ki-key fs-2x" aria-hidden="true" />
          <p className="mb-0">
            {emptyText ?? gettext("No API keys yet.")}
            {mayCreate && ` ${gettext("Create one to call it from your own code.")}`}
          </p>
        </div>
      )}

      {creating && (
        <CreateKeyDialog
          busy={busy}
          error={createError}
          onCreate={(name, description, expiresInDays) => void create(name, description, expiresInDays)}
          onCancel={() => setCreating(false)}
        />
      )}
      {created && <NewKeyDialog created={created} quickStart={quickStart} onClose={() => setCreated(null)} />}
      {deleting && (
        <Modal
          show
          title={interpolate(gettext("Delete %(name)s?"), { name: deleting.name })}
          onOk={() => {
            const keyId = deleting.keyId;
            setDeleting(null);
            void change(() => deleteApiKey(sessionContext, keyId));
          }}
          onCancel={() => setDeleting(null)}
        >
          <p className="mb-0">
            {gettext(
              "Code that uses this key stops working at once, and its budgets are detached. This can't be undone.",
            )}
          </p>
        </Modal>
      )}
    </div>
  );
}
