/**
 * What a report's query shows before its answer, or instead of it: that it is loading, or the api's error.
 *
 * Props:
 * - isPending (boolean): Whether there is no answer yet.
 * - error (Error | null): The query's error, whose message is the api's.
 */
import { gettext } from "@smarter/common";

export interface ReportStatusProps {
  isPending: boolean;
  error: Error | null;
}

export function ReportStatus({ isPending, error }: ReportStatusProps) {
  return (
    <>
      {isPending && <p className="text-muted">{gettext("Loading…")}</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error.message}
        </div>
      )}
    </>
  );
}
