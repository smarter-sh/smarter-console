/** An LLMHost's lifecycle statuses, and its events, named: its detail and the LLMHosts report show the same names. */
import { gettext } from "@smarter/common";

import type { LLMHostReportEvent } from "../contract.gen";

import type { HostStatus } from "./Types";

/** The statuses, named. */
export function hostStatusNames(): Record<HostStatus, string> {
  return {
    provisioning: gettext("Provisioning"),
    pending: gettext("Pending"),
    downloading: gettext("Downloading"),
    deploying: gettext("Deploying"),
    active: gettext("Active"),
    degraded: gettext("Degraded"),
    inactive: gettext("Inactive"),
    error: gettext("Error"),
  };
}

/** The events, named. */
export function hostEventNames(): Record<LLMHostReportEvent["eventType"], string> {
  return {
    launched: gettext("Launched"),
    status_changed: gettext("Status changed"),
    destroyed: gettext("Destroyed"),
    nodes_scaled: gettext("Nodes scaled"),
    error: gettext("Error"),
  };
}
