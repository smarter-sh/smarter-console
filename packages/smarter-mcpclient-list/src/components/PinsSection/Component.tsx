/**
 * PinsSection React Component
 *
 * The Tool definitions section of an MCPClient's Details tab. Smarter pins each definition that the MCP server
 * gives a tool, or its instructions, and offers the LLM only the approved ones. A definition that is new or changed
 * after the first catalog awaits a decision: this section shows it beside the approved definition that it would
 * replace, with Approve and Reject buttons, then the definitions already decided. See
 * smarter.apps.backoffice.mcpclient.pins in the Smarter backend.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - mcpclient (MCPClient): The MCPClient, which pins its tools.
 *
 * Usage:
 * <PinsSection sessionContext={sessionContext} mcpclient={mcpclient} />
 */
import {
  DetailField,
  DetailSection,
  DetailValue,
  formatDateTime,
  gettext,
  interpolate,
  ngettext,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import { useMutation, useQuery } from "@tanstack/react-query";

import { decidePin, fetchPins, pinLabel, PINS_QUERY_KEY } from "../../lib/pins";
import type { MCPClient, MCPToolPin, MCPToolPinDecision, MCPToolPinState } from "../../lib/Types";

export interface PinsSectionProps {
  sessionContext: SessionContext;
  mcpclient: MCPClient;
}

/** The badge class and label of a decided pin's state. */
function decidedState(state: MCPToolPinState): { badge: string; label: string } {
  if (state === "rejected") return { badge: "badge-light-danger", label: gettext("Rejected") };
  return { badge: "badge-light-success", label: gettext("Approved") };
}

/** Who decided a pin, and when. */
function decidedText(pin: MCPToolPin): string {
  if (!pin.decidedBy) return gettext("Approved on first sight");
  const when = pin.decidedAt ? formatDateTime(pin.decidedAt) : "";
  return interpolate(gettext("%(user)s, %(when)s"), { user: pin.decidedBy, when });
}

interface PendingPinProps {
  pin: MCPToolPin;
  isDeciding: boolean;
  onDecide: (pin: MCPToolPin, decision: MCPToolPinDecision) => void;
}

/** A definition that awaits a decision, beside the approved one that it would replace. */
function PendingPin({ pin, isDeciding, onDecide }: PendingPinProps) {
  const label = pinLabel(pin);
  return (
    <DetailField label={label} wide>
      <div className="d-flex flex-column gap-2">
        {pin.previousDefinition ? (
          <>
            <div className="fw-semibold text-gray-700">{gettext("Approved definition")}</div>
            <DetailValue value={pin.previousDefinition} type="json" />
            <div className="fw-semibold text-gray-700">{gettext("New definition")}</div>
          </>
        ) : (
          <div className="fw-semibold text-gray-700">{gettext("New, never approved before")}</div>
        )}
        <DetailValue value={pin.definition} type="json" />
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={isDeciding}
            aria-label={interpolate(gettext("Approve %(name)s"), { name: label })}
            onClick={() => onDecide(pin, "approve")}
          >
            {gettext("Approve")}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-light-danger"
            disabled={isDeciding}
            aria-label={interpolate(gettext("Reject %(name)s"), { name: label })}
            onClick={() => onDecide(pin, "reject")}
          >
            {gettext("Reject")}
          </button>
        </div>
      </div>
    </DetailField>
  );
}

/** The definitions already decided, newest first. */
function DecidedPins({ pins }: { pins: MCPToolPin[] }) {
  return (
    <DetailField
      label={gettext("Decided definitions")}
      wide
      help={gettext("The LLM is offered a tool's approved definitions, and never a rejected one.")}
    >
      {pins.length ? (
        <table className="table table-sm table-row-dashed align-middle mb-0">
          <thead>
            <tr className="text-gray-600 fw-semibold">
              <th>{gettext("Definition")}</th>
              <th>{gettext("State")}</th>
              <th>{gettext("Decided by")}</th>
            </tr>
          </thead>
          <tbody>
            {pins.map((pin) => {
              const state = decidedState(pin.state);
              return (
                <tr key={pin.id}>
                  <td>
                    <code>{pinLabel(pin)}</code>
                  </td>
                  <td>
                    <span className={`badge ${state.badge} fw-semibold`}>{state.label}</span>
                  </td>
                  <td>{decidedText(pin)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <span className="text-gray-600">{gettext("None yet.")}</span>
      )}
    </DetailField>
  );
}

function PinsSection({ sessionContext, mcpclient }: PinsSectionProps) {
  const queryClient = useSmarterQueryClient();
  const queryKey = [PINS_QUERY_KEY, mcpclient.hashedId];
  const query = useQuery(
    {
      queryKey,
      queryFn: ({ signal }) => fetchPins(sessionContext, mcpclient, signal),
    },
    queryClient,
  );
  const mutation = useMutation(
    {
      mutationFn: ({ pin, decision }: { pin: MCPToolPin; decision: MCPToolPinDecision }) =>
        decidePin(sessionContext, mcpclient, pin.id, decision),
      onSettled: () => queryClient.invalidateQueries({ queryKey }),
    },
    queryClient,
  );

  const pins = query.data?.pins ?? [];
  const pending = pins.filter((pin) => pin.state === "pending");
  const decided = pins.filter((pin) => pin.state !== "pending");

  return (
    <DetailSection title={gettext("Tool definitions")} icon="shield-tick">
      {query.isPending && (
        <DetailField label={gettext("Pinned definitions")} wide>
          <span className="text-gray-600">{gettext("Loading…")}</span>
        </DetailField>
      )}
      {query.isError && (
        <DetailField label={gettext("Pinned definitions")} wide>
          <div className="alert alert-danger py-2 mb-0" role="alert">
            {query.error.message}
          </div>
        </DetailField>
      )}
      {query.data && (
        <>
          <DetailField
            label={gettext("Awaiting a decision")}
            wide
            help={gettext(
              "A tool definition that is new or changed after the first catalog is withheld from the LLM until it is approved.",
            )}
          >
            <span className={pending.length ? "fw-semibold text-warning" : "text-gray-600"}>
              {pending.length
                ? interpolate(
                    ngettext(
                      "%(count)s definition awaits a decision.",
                      "%(count)s definitions await a decision.",
                      pending.length,
                    ),
                    { count: pending.length },
                  )
                : gettext("No definition awaits a decision.")}
            </span>
          </DetailField>
          {pending.map((pin) => (
            <PendingPin
              key={pin.id}
              pin={pin}
              isDeciding={mutation.isPending}
              onDecide={(chosen, decision) => mutation.mutate({ pin: chosen, decision })}
            />
          ))}
          {mutation.isError && (
            <DetailField label={gettext("Decision")} wide>
              <div className="alert alert-danger py-2 mb-0" role="alert">
                {mutation.error.message}
              </div>
            </DetailField>
          )}
          <DecidedPins pins={decided} />
        </>
      )}
    </DetailSection>
  );
}

export default PinsSection;
