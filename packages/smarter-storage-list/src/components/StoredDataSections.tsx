/** The sections that the details of a Database and a FileStore share: how full it is, and when its data is deleted. */
import { DetailField, DetailSection, gettext } from "@smarter/common";

import { formatDay, lifecycleText } from "../lib/format";
import type { StoredData } from "../lib/Types";
import { Usage } from "./Usage";

export function StoredDataSections({ stored }: { stored: StoredData }) {
  return (
    <>
      {stored.statusReason && (
        <div className="alert alert-warning" role="status">
          {stored.statusReason}
        </div>
      )}
      <DetailSection title={gettext("Space")} icon="chart-pie-simple">
        <DetailField label={gettext("Space used")}>
          <Usage stored={stored} />
        </DetailField>
        <DetailField label={gettext("Measured")} value={stored.measuredAt} type="dateTime" />
      </DetailSection>
      <DetailSection title={gettext("Lifecycle")} icon="calendar">
        <DetailField label={gettext("Data is deleted")} value={lifecycleText(stored)} />
        <DetailField
          label={gettext("Next deletion")}
          value={stored.deletesOn && formatDay(stored.deletesOn)}
          help={gettext("Smarter emails the owner 30 days and 7 days before.")}
        />
        <DetailField label={gettext("Last used")} value={stored.lastUsedAt} type="dateTime" />
      </DetailSection>
    </>
  );
}
