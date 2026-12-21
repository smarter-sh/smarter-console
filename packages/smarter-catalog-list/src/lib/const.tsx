import { gettext, interpolate } from "@smarter/common";

import packageJson from "../../package.json" with { type: "json" };

export const platformName = "Smarter";
export const projectName = packageJson.name;
export const projectVersion = packageJson.version;
export const loggerPrefix = `[${platformName} ${projectName} v${projectVersion}]`;

/**
 * A price as the Catalog writes it, with its currency, e.g. "12.00 CAD". The price stays the exact decimal string
 * that the Catalog stores: a number would round it.
 */
export function priceLabel(price: string | undefined, currency: string): string {
  return interpolate(gettext("%(price)s %(currency)s"), { price: price ?? "0", currency });
}
