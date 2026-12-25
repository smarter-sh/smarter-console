/** Sizes, in the language of the page. */
import { currentLanguage } from "./i18n";

const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte"];

/**
 * A number of bytes, in the largest unit that fits, e.g. "1.5 MB".
 *
 * @param bytes - The number.
 * @returns The text.
 */
export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  // "bytes" is written in full, because its short form has no plural: "0 byte".
  const unitDisplay = unit === 0 ? "long" : "short";
  const options = { style: "unit", unit: UNITS[unit], unitDisplay, maximumFractionDigits: 1 };
  return new Intl.NumberFormat(currentLanguage(), options as Intl.NumberFormatOptions).format(value);
}
