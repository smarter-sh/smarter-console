/** The parts that the Add New User and Add New Account pages share, besides their EntryForm: results and buttons. */
import { gettext } from "@smarter/common";
import { useRef, type ChangeEvent } from "react";

import { readCsvFile } from "@/lib/spreadsheet";

interface ResultBadgeProps {
  label: string;
  /** The theme's color. */
  color: string;
  /** Why the row was refused, or empty. */
  message: string;
}

export function ResultBadge({ label, color, message }: ResultBadgeProps) {
  return (
    <>
      <span className={`badge badge-light-${color}`}>{label}</span>
      {message && <div className="text-danger fs-7 mt-1">{message}</div>}
    </>
  );
}

interface CsvActionsProps {
  busy: boolean;
  templateUrl: string;
  templateName: string;
  /** Called with a CSV file's text. */
  onFile: (text: string) => void;
}

/** The buttons of a card's heading that download the template, and open a CSV file. */
export function CsvActions({ busy, templateUrl, templateName, onFile }: CsvActionsProps) {
  const fileInput = useRef<HTMLInputElement>(null);

  async function openFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await readCsvFile(file);
    onFile(text);
    // so that choosing the same file again, after fixing it, opens it again.
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <div className="card-toolbar gap-2">
      <a className="btn btn-sm btn-light" href={templateUrl} download={templateName}>
        <i className="ki-outline ki-cloud-download fs-4" aria-hidden="true" />
        {gettext("CSV template")}
      </a>
      <button type="button" className="btn btn-sm btn-light" disabled={busy} onClick={() => fileInput.current?.click()}>
        <i className="ki-outline ki-file-up fs-4" aria-hidden="true" />
        {gettext("Open a CSV file")}
      </button>
      <input
        ref={fileInput}
        type="file"
        accept=".csv,.tsv,.txt,text/csv"
        className="d-none"
        aria-label={gettext("CSV file")}
        onChange={(event) => void openFile(event)}
      />
    </div>
  );
}

interface BatchActionsProps {
  busy: boolean;
  /** Whether there is a row to check. */
  canCheck: boolean;
  /** The label of the button that adds the rows that can be, or null when none can be yet. */
  addLabel: string | null;
  /** How many rows are done, in words, or empty. */
  doneText: string;
  /** How many rows need a change, in words, or empty. */
  refusedText: string;
  onClear: () => void;
  onCheck: () => void;
  onAdd: () => void;
}

export function BatchActions(props: BatchActionsProps) {
  const { busy, canCheck, addLabel, doneText, refusedText } = props;
  return (
    <div className="card-footer d-flex flex-wrap align-items-center gap-3 py-5">
      <button type="button" className="btn btn-sm btn-light" disabled={busy} onClick={props.onClear}>
        {gettext("Clear")}
      </button>
      <span role="status" className="ms-auto text-gray-700">
        {busy && gettext("Working...")}
        {!busy && doneText} {!busy && refusedText}
      </span>
      <button
        type="button"
        className={`btn btn-sm ${addLabel ? "btn-light" : "btn-primary"}`}
        disabled={busy || !canCheck}
        onClick={props.onCheck}
      >
        {gettext("Check")}
      </button>
      {addLabel && (
        <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={props.onAdd}>
          {addLabel}
        </button>
      )}
    </div>
  );
}
