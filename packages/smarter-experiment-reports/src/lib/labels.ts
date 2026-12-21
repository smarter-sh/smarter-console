/**
 * The words of the A/B test report: the names of a variant, a verdict and a mode, and how a p-value and a variant's
 * changes are written. Each is a function, so that gettext() runs when the report renders, in the person's language.
 */
import { currentLanguage, gettext, interpolate } from "@smarter/common";

import type { ExperimentReport, ExperimentVariantRow } from "../contract.gen";

/** The name of the control in every experiment. See CONTROL_VARIANT in the Smarter backend. */
export const CONTROL_VARIANT = "a";

/** How a variant compares with the control. */
type ExperimentVerdict = ExperimentVariantRow["verdict"];

/** How an experiment shows its variants: in turn to sessions (split), or two answers at once (side by side). */
type ExperimentMode = NonNullable<ExperimentReport["mode"]>;

/** A variant's name, with the control's marked, e.g. "a (control)". */
export function variantName(variant: string): string {
  if (variant === CONTROL_VARIANT) return interpolate(gettext("%(variant)s (control)"), { variant });
  return variant;
}

/** The name of a verdict. */
export function verdictName(verdict: ExperimentVerdict): string {
  const names: Record<ExperimentVerdict, string> = {
    control: "",
    better: gettext("Better"),
    worse: gettext("Worse"),
    no_difference: gettext("No significant difference"),
    too_few: gettext("Too few to tell"),
  };
  return names[verdict];
}

/** The name of a mode. */
export function modeName(mode: ExperimentMode): string {
  if (mode === "sideBySide") return gettext("Side by side");
  return gettext("Split");
}

/** A p-value, e.g. "0.0039", or "< 0.0001" for a smaller one. */
export function formatPValue(pValue: number): string {
  if (pValue < 0.0001) return "< 0.0001";
  const formatter = new Intl.NumberFormat(currentLanguage(), { maximumSignificantDigits: 2 });
  return formatter.format(pValue);
}

/** A variant's changes to the prompt settings, e.g. "defaultModel: gpt-4o; defaultTemperature: 0.1". */
export function changesText(changes: ExperimentVariantRow["changes"]): string {
  const parts: string[] = [];
  for (const [setting, value] of Object.entries(changes)) {
    parts.push(`${setting}: ${typeof value === "string" ? value : JSON.stringify(value)}`);
  }
  return parts.join("; ");
}
