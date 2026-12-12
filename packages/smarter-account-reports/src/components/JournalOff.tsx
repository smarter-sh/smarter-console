/**
 * Says that requests aren't being recorded, above a report of the journal, which then counts nothing new.
 *
 * Props:
 * - message (string, optional): What that means for the report, translated. By default, what it means for a class's or a
 *   student's progress.
 */
import { gettext } from "@smarter/common";

export interface JournalOffProps {
  message?: string;
}

export function JournalOff({ message }: JournalOffProps) {
  return (
    <div className="alert alert-warning mb-0" role="status">
      {message ??
        gettext(
          "The journal is off, so requests aren't being recorded. Nothing new is counted here, and a student of whom " +
            "nothing is known is shown as Unknown, not as Not started.",
        )}
    </div>
  );
}
