import { gettext } from "@smarter/common";

import packageJson from "../../package.json" with { type: "json" };
import type { InterviewMode } from "./Types";

export const platformName = "Smarter";
export const projectName = packageJson.name;
export const projectVersion = packageJson.version;
export const loggerPrefix = `[${platformName} ${projectName} v${projectVersion}]`;

/** An Interview's mode, as the list shows it. */
export function modeLabel(mode: InterviewMode): string {
  switch (mode) {
    case "survey":
      return gettext("Survey");
    case "quiz":
      return gettext("Quiz");
    case "order":
      return gettext("Order");
    case "booking":
      return gettext("Booking");
    case "application":
      return gettext("Application");
    case "triage":
      return gettext("Triage");
    case "attestation":
      return gettext("Attestation");
    case "poll":
      return gettext("Poll");
    case "checklist":
      return gettext("Checklist");
    default:
      return mode;
  }
}
