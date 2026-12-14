/**
 * SuggestionBox React Component
 *
 * A text box that suggests values, in the browser's own autocomplete list (a datalist). It takes any other text too.
 *
 * Props:
 * - value (string): The text in the box.
 * - suggestions ({ value, label? }[]): What it suggests. The browser searches the label too, e.g. for a code.
 * - error (Error | null): Why the suggestions couldn't be loaded, shown under the box, if any.
 * - onChange ((text: string) => void): Called on every keystroke, and when a suggestion is chosen.
 * - The other props are the input's own.
 *
 * Usage:
 * <SuggestionBox value={city} suggestions={[{ value: "Vancouver" }]} onChange={setCity} />
 */
import { useId, type ComponentProps } from "react";

import { accountErrors } from "@/lib/account";

interface SuggestionBoxProps extends Omit<ComponentProps<"input">, "onChange" | "value" | "list" | "type"> {
  value: string;
  suggestions: { value: string; label?: string }[];
  error?: Error | null;
  onChange: (text: string) => void;
}

export function SuggestionBox({ suggestions, error, onChange, ...inputProps }: SuggestionBoxProps) {
  const listId = useId();
  return (
    <>
      <input
        {...inputProps}
        type="search"
        list={listId}
        autoComplete="off"
        // so that typing replaces the value, for which the browser would suggest nothing else.
        onFocus={(event) => event.target.select()}
        onChange={(event) => onChange(event.target.value)}
      />
      <datalist id={listId}>
        {suggestions.map(({ value, label }) => (
          <option key={label ?? value} value={value}>
            {label}
          </option>
        ))}
      </datalist>
      {error && (
        <div className="form-text text-danger" role="alert">
          {accountErrors(error).detail}
        </div>
      )}
    </>
  );
}
