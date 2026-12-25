/** What Smarter backs up, and a button that emails the owner a link to a new backup. */
import { DetailField, DetailSection, gettext, type SessionContext, useSmarterQueryClient } from "@smarter/common";
import { useMutation } from "@tanstack/react-query";

import { emailBackup } from "../lib/api";
import type { Database } from "../lib/Types";

export function BackupSection({ sessionContext, database }: { sessionContext: SessionContext; database: Database }) {
  const backup = useMutation({ mutationFn: () => emailBackup(sessionContext, database.id) }, useSmarterQueryClient());
  return (
    <DetailSection title={gettext("Backups")} icon="cloud-download">
      <DetailField label={gettext("Take a copy with you")} wide>
        <p className="mb-3">
          {gettext(
            "Smarter backs the database up every night, and before each SQL script. You can also have a complete backup of your own.",
          )}
        </p>
        <button
          type="button"
          className="btn btn-sm btn-light-primary"
          disabled={backup.isPending || backup.isSuccess}
          onClick={() => backup.mutate()}
        >
          {gettext("Email me a backup")}
        </button>
        {backup.isSuccess && (
          <p className="text-success mt-3 mb-0" role="status">
            {gettext("A link to your backup will arrive by email in a few minutes.")}
          </p>
        )}
        {backup.error && (
          <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
            {backup.error.message}
          </div>
        )}
      </DetailField>
    </DetailSection>
  );
}
