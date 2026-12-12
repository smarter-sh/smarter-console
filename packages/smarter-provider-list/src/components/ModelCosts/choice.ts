/**
 * The model that the Model costs reports show, as the Reports page's query string names it: its Provider's id, a
 * hyphen, and its name, e.g. "3-gpt-4o-mini-2024-07-18". A model's name may have hyphens and slashes of its own.
 */
import type { ModelKey } from "./api";

/** A model, as the query string names it. */
export function modelChoice({ providerId, model }: ModelKey): string {
  return `${providerId}-${model}`;
}

/** The model that a choice names, or null for every model: no choice, or one that names none. */
export function parseModelChoice(choice: string | null): ModelKey | null {
  const match = /^(\d+)-(.+)$/.exec(choice ?? "");
  if (!match) return null;
  return { providerId: Number(match[1]), model: match[2] };
}
