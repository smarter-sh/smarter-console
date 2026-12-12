/** The button that returns to the summary, from a guardrail's detail or the events. It isn't printed. */
import { gettext } from "@smarter/common";
import { NO_PRINT_CLASS } from "@smarter/common/reports";

export function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" className={`btn btn-sm btn-light mb-5 ${NO_PRINT_CLASS}`} onClick={onBack}>
      <i className="ki-outline ki-arrow-left fs-5" aria-hidden="true" />
      {gettext("Back to the guardrails")}
    </button>
  );
}
