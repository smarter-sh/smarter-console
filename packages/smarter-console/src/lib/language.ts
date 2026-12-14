/** The language that the user's browser prefers, among the console's. */
import type { ConsoleLanguageOption } from "@/contract.gen";

/** The language when the browser prefers none of the console's. */
const DEFAULT_LANGUAGE = "en";

/** A language tag without its region, e.g. pt for pt-BR. */
function primaryLanguage(tag: string): string {
  return tag.toLowerCase().split("-")[0];
}

/**
 * The first of the browser's preferred languages that the console has.
 *
 * @param languages - The console's languages.
 * @param preferred - The browser's, the most preferred first.
 * @returns Its code. Another region's counts, e.g. pt-br for a browser in pt-PT, and es for one in es-MX.
 */
export function browserLanguage(
  languages: ConsoleLanguageOption[],
  preferred: readonly string[] = navigator.languages,
): string {
  const codes = languages.map(({ code }) => code);
  for (const tag of preferred) {
    const same = codes.find((code) => code.toLowerCase() === tag.toLowerCase());
    const similar = codes.find((code) => primaryLanguage(code) === primaryLanguage(tag));
    const found = same ?? similar;
    if (found) return found;
  }
  return DEFAULT_LANGUAGE;
}
