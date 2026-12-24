/** The requirements and the decisions that the person stated or confirmed, with their reasons, and App Builder's notes. */
import { gettext } from "@smarter/common";

import type { AppRecordItem } from "../contract.gen";

/** The records of one kind, under their heading. */
function RecordList({ heading, records }: { heading: string; records: AppRecordItem[] }) {
  if (records.length === 0) return null;
  return (
    <>
      <h2 className="fs-5 fw-bold">{heading}</h2>
      <ul>
        {records.map((record) => (
          <li key={record.key} className="mb-2">
            {record.text}
            {record.reason && <div className="text-muted fs-7">{record.reason}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}

/** The requirements, then the decisions, then what App Builder noted for itself. */
export function RecordsPanel({ records }: { records: AppRecordItem[] }) {
  if (records.length === 0) {
    return <p className="smarter-app-builder-empty">{gettext("Nothing has been recorded yet.")}</p>;
  }
  const requirements = records.filter((record) => record.kind === "requirement");
  const decisions = records.filter((record) => record.kind === "decision");
  const notes = records.filter((record) => record.kind === "note");
  return (
    <>
      <RecordList heading={gettext("Requirements")} records={requirements} />
      <RecordList heading={gettext("Decisions")} records={decisions} />
      <RecordList heading={gettext("App Builder's notes")} records={notes} />
    </>
  );
}
