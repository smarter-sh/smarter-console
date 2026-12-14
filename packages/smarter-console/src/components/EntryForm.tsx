/**
 * EntryForm React Component
 *
 * The form of the pages that add and change users and accounts: a row for each field, with what it means, and a column
 * for each thing to add or change. There is one column unless a CSV file, or cells pasted from a spreadsheet, have
 * more. Each column's heading has what the api said about it.
 *
 * Props:
 * - rows (Row[]): What to add or change, each of which is a column.
 * - sections (EntrySection<Row>[]): The fields, in groups. A field that has sharedControl has one control for every
 *   column; any other has one in each column, from its control(). A section's footer is under its fields.
 * - busy (boolean): Whether the rows are being checked or added, so that none may change.
 * - texts (EntryFormTexts): The words for a column, translated.
 * - result ((row: Row) => ReactNode): What the api said about a row, if anything.
 * - isRefused ((row: Row) => boolean): Whether it refused the row, which the page then scrolls to.
 * - onRemove ((id: string) => void): Removes a column.
 * - onPasteCells ((text: string) => void): Called with the cells of a spreadsheet that were pasted into any field.
 *   The last four are for a form that adds things. One that changes something, which has one row, leaves them out.
 *
 * Usage: see NewUserForm, EditUserForm and AccountForm.
 */
import { useId, type ReactNode } from "react";

import { pasteCells } from "@/lib/batch";

import "./EntryForm.css";

/** What a control of a field needs to be accessible. */
export interface ControlProps {
  "aria-label"?: string;
  "aria-describedby"?: string;
}

export interface EntryField<Row> {
  name: string;
  label: string;
  help?: ReactNode;
  /** The field's control in a row's column. */
  control?: (row: Row, props: ControlProps) => ReactNode;
  /** The one control of a field that every column shares. */
  sharedControl?: (props: ControlProps) => ReactNode;
}

export interface EntrySection<Row> {
  heading: string;
  help?: string;
  fields: EntryField<Row>[];
  /** What the fields result in, under them, across the form. Only with one row: several have no room for it. */
  footer?: (row: Row) => ReactNode;
}

export interface EntryFormTexts {
  /** A column's heading, when there are several, e.g. "Account 3". */
  column: (number: number) => string;
  /** The name of the button that removes a column, e.g. "Remove account 3". */
  remove: (number: number) => string;
  /** A field's name in one of several columns, e.g. "Country, account 3". */
  field: (label: string, number: number) => string;
}

interface EntryFormProps<Row> {
  rows: Row[];
  sections: EntrySection<Row>[];
  busy: boolean;
  texts: EntryFormTexts;
  result?: (row: Row) => ReactNode;
  isRefused?: (row: Row) => boolean;
  onRemove?: (id: string) => void;
  onPasteCells?: (text: string) => void;
}

/** The columns' classes: labels on the left half, and a control that stays wide enough to read. */
const LABEL_CLASS = "smarter-entry-form-label min-w-300px w-lg-50 pe-10";
const CONTROL_CLASS = "min-w-250px";

export function EntryForm<Row extends { id: string }>(props: EntryFormProps<Row>) {
  const { rows, sections, busy, texts, result, isRefused, onRemove, onPasteCells } = props;
  const formId = useId();
  const several = rows.length > 1;
  const results = rows.map((row) => result?.(row));

  return (
    <div
      className="table-responsive smarter-entry-form"
      onPaste={onPasteCells && ((event) => pasteCells(event, busy, onPasteCells))}
    >
      <table className="table align-top gs-5 mb-0">
        {(several || Boolean(results[0])) && (
          <thead>
            <tr className="align-top">
              <td className={LABEL_CLASS} />
              {rows.map((row, index) => (
                <th key={row.id} scope="col" className={CONTROL_CLASS} data-refused={isRefused?.(row) || undefined}>
                  {several && (
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <span>{texts.column(index + 1)}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-icon btn-light"
                        aria-label={texts.remove(index + 1)}
                        disabled={busy}
                        onClick={() => onRemove?.(row.id)}
                      >
                        <i className="ki-outline ki-trash" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {results[index]}
                </th>
              ))}
            </tr>
          </thead>
        )}
        {sections.map((section, sectionIndex) => (
          <tbody key={section.heading}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={rows.length + 1}
                className={`px-0 pb-4 ${sectionIndex > 0 ? "pt-10" : "pt-0"}`}
              >
                {/* in the colors of the help box at the top of the page, so that it isn't taken for a field. */}
                <div className="bg-light-primary border border-primary border-opacity-25 border-start border-start-4 border-start-primary rounded-1 px-5 py-4">
                  <div className="smarter-entry-form-heading">
                    <h4 className="fs-4 fw-bold text-gray-900 mb-0">{section.heading}</h4>
                    {section.help && <div className="fs-7 fw-normal text-gray-700 mt-1">{section.help}</div>}
                  </div>
                </div>
              </th>
            </tr>
            {section.fields.map((field) => {
              const helpId = `${formId}-${field.name}-help`;
              const describedBy = field.help ? helpId : undefined;
              return (
                <tr key={field.name} className={field.help ? undefined : "align-middle"}>
                  <th scope="row" className={LABEL_CLASS}>
                    <div className="fs-6 fw-semibold text-gray-900">{field.label}</div>
                    {field.help && (
                      <div id={helpId} className="fs-7 fw-normal text-gray-700 mt-1">
                        {field.help}
                      </div>
                    )}
                  </th>
                  {field.sharedControl && (
                    <td colSpan={rows.length} className={CONTROL_CLASS}>
                      <div className="smarter-entry-form-shared">
                        {field.sharedControl({ "aria-label": field.label, "aria-describedby": describedBy })}
                      </div>
                    </td>
                  )}
                  {field.control &&
                    rows.map((row, index) => (
                      <td key={row.id} className={CONTROL_CLASS}>
                        {field.control?.(row, {
                          "aria-label": several ? texts.field(field.label, index + 1) : field.label,
                          "aria-describedby": describedBy,
                        })}
                      </td>
                    ))}
                </tr>
              );
            })}
            {section.footer && !several && (
              <tr>
                <td colSpan={2} className="px-0 pt-5">
                  {section.footer(rows[0])}
                </td>
              </tr>
            )}
          </tbody>
        ))}
      </table>
    </div>
  );
}

interface SwitchProps extends ControlProps {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}

/** A yes-or-no field's control. */
export function Switch({ onChange, ...inputProps }: SwitchProps) {
  return (
    <div className="form-check form-switch">
      <input
        {...inputProps}
        className="form-check-input"
        type="checkbox"
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}
