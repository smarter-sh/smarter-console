/**
 * A menu that chooses what a report shows, beside its label, e.g. which requests or which statuses. It isn't printed.
 *
 * Props:
 * - label (string, optional): The menu's label, translated. "Show" by default.
 * - value: The chosen option's value.
 * - options: The options, in order, each with its value and its label, translated.
 * - onChange: Called with the value that the user chooses.
 *
 * Usage:
 * <ChoiceMenu value={kind} options={[{ value: "prompts", label: gettext("Prompts") }]} onChange={setKind} />
 */
import { gettext } from "@smarter/common";
import { NO_PRINT_CLASS } from "@smarter/common/reports";
import { useId } from "react";

/** An option of the menu. */
export interface Choice<V extends string> {
  value: V;
  label: string;
}

export interface ChoiceMenuProps<V extends string> {
  label?: string;
  value: V;
  options: Choice<V>[];
  onChange: (value: V) => void;
}

export function ChoiceMenu<V extends string>({ label, value, options, onChange }: ChoiceMenuProps<V>) {
  const id = useId();
  function choose(chosen: string) {
    const option = options.find((candidate) => candidate.value === chosen);
    if (option) onChange(option.value);
  }
  return (
    <div className={`smarter-report-control smarter-report-control-inline ${NO_PRINT_CLASS}`}>
      <label htmlFor={id}>{label ?? gettext("Show")}</label>
      <select
        id={id}
        className="form-select form-select-sm w-auto"
        value={value}
        onChange={(event) => choose(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default ChoiceMenu;
