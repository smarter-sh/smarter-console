/**
 * The tables and totals of a usage report: each table in a card of its own, with its CSV download, and the range's
 * totals as figures.
 */
import { gettext, interpolate } from "../lib/i18n";

import { NO_PRINT_CLASS } from "./print";
import {
  footTable,
  tableCsv,
  tableCsvFileName,
  type FootingError,
  type ReportCell,
  type ReportColumn,
  type ReportTable,
} from "./reports";
import "./styles.css";

/** A number of the range's totals, named by its label. */
export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="smarter-report-stat" role="group" aria-label={label}>
      <span className="smarter-report-stat-value">{value}</span>
      <span className="smarter-report-stat-label" aria-hidden="true">
        {label}
      </span>
    </div>
  );
}

/** A row of figures: the range's totals. */
export function StatSummary({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <div className="smarter-report-summary">
      {stats.map((stat) => (
        <Stat key={stat.label} value={stat.value} label={stat.label} />
      ))}
    </div>
  );
}

/** The class of a column's cells: numbers align to the right, so that their digits line up, and long text wraps. */
function alignment(column: ReportColumn | undefined): string | undefined {
  if (column?.numeric) return "text-end";
  if (column?.wraps) return "smarter-report-wraps";
  return undefined;
}

/** A cell's content: its text, or a button with its text when it opens what it names. */
function CellContent({ cell }: { cell: ReportCell }) {
  if (!cell.onSelect) return <>{cell.text}</>;
  return (
    <button type="button" className="btn btn-link text-primary p-0 fs-7 text-start" onClick={cell.onSelect}>
      {cell.text}
    </button>
  );
}

/** A row of a table: its first cell names the row. */
function TableRow({ cells, columns, bold }: { cells: ReportCell[]; columns: ReportColumn[]; bold: boolean }) {
  return (
    <tr className={bold ? "fw-bold" : undefined}>
      {cells.map((cell, index) =>
        index === 0 ? (
          <th key={index} scope="row" className={bold ? undefined : "fw-normal"}>
            <CellContent cell={cell} />
          </th>
        ) : (
          <td key={index} className={alignment(columns[index])}>
            <CellContent cell={cell} />
          </td>
        ),
      )}
    </tr>
  );
}

/** The columns of a table that don't foot: their rows add up to a figure other than their total. */
function FootingErrors({ errors }: { errors: FootingError[] }) {
  if (errors.length === 0) return null;
  return (
    <div className="alert alert-warning py-2 px-4 mb-0 fs-7" role="alert">
      <strong>{gettext("This table doesn't foot.")}</strong>
      <ul className="mb-0 ps-5">
        {errors.map((error) => (
          <li key={error.column}>
            {interpolate(gettext("%(column)s: the rows add up to %(rows)s, but the total is %(total)s."), {
              column: error.column,
              rows: error.rows,
              total: error.total,
            })}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A table of a report, in a card of its own, with its CSV download, named by its file name. Every table with rows has
 * a totals row, and says so when its rows don't add up to it: see footTable.
 */
export function ReportTableView({ table, fileName }: { table: ReportTable; fileName: string }) {
  const csv = `data:text/csv;charset=utf-8,${encodeURIComponent(tableCsv(table))}`;
  const { totals, errors } = footTable(table);
  return (
    <section className="smarter-report-card">
      <div className="smarter-report-card-header">
        <h4 className="smarter-report-heading">{table.title}</h4>
        <a
          className={`btn btn-sm btn-light border ${NO_PRINT_CLASS}`}
          href={csv}
          download={fileName}
          aria-label={interpolate(gettext("Download %(table)s as CSV"), { table: table.title })}
        >
          <i className="ki-outline ki-file-down fs-5" aria-hidden="true" />
          {gettext("Download CSV")}
        </a>
      </div>
      {table.rows.length === 0 ? (
        <p className="smarter-report-muted smarter-report-card-empty">{table.empty}</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-row-dashed align-middle fs-7 mb-0 smarter-report-table">
            <thead>
              <tr className="text-muted fw-semibold">
                {table.columns.map((column) => (
                  <th key={column.csvHeader} scope="col" className={alignment(column)}>
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <TableRow key={index} cells={row} columns={table.columns} bold={false} />
              ))}
            </tbody>
            {totals && (
              <tfoot>
                <TableRow cells={totals} columns={table.columns} bold />
              </tfoot>
            )}
          </table>
        </div>
      )}
      <FootingErrors errors={errors} />
    </section>
  );
}

/** A report's tables: at most two side by side, one on narrow screens. */
export function ReportTables({
  tables,
  resourceName,
  report,
}: {
  tables: ReportTable[];
  /** The name of the report's resource, for the CSV files' names. */
  resourceName: string;
  report: { start: string; end: string };
}) {
  return (
    <div className="smarter-report-tables">
      {tables.map((table) => (
        <ReportTableView key={table.csvName} table={table} fileName={tableCsvFileName(resourceName, report, table)} />
      ))}
    </div>
  );
}
