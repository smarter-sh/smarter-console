/** Says that requests aren't being recorded, above a progress report, which then counts nothing new. */
import { gettext } from "@smarter/common";

export function JournalOff() {
  return (
    <div className="alert alert-warning mb-0" role="status">
      {gettext(
        "The journal is off, so requests aren't being recorded. Nothing new is counted here, and a student of whom " +
          "nothing is known is shown as Unknown, not as Not started.",
      )}
    </div>
  );
}
