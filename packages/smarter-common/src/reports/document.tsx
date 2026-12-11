/**
 * A report as a printable document: its heading, a few lines that describe it, its Print button, and its body. Print
 * prints the document alone (see ./print): not the page around it, nor the parts marked NO_PRINT_CLASS. Every report
 * renders its body inside one, so that every report prints the same way.
 */
import { useRef, type ReactNode } from "react";

import { gettext } from "../lib/i18n";

import { NO_PRINT_CLASS, printElement } from "./print";

export interface PrintableReportProps {
  /** The report's heading, which also names the document. */
  heading: string;
  /** The printed document's title, which the browser offers as the PDF's file name, e.g. with the report's range. */
  printTitle: string;
  /** The lines under the heading, e.g. the report's range, filters and scope. */
  details?: ReactNode;
  children: ReactNode;
}

export function PrintableReport({ heading, printTitle, details, children }: PrintableReportProps) {
  const element = useRef<HTMLElement>(null);

  function print() {
    if (element.current) printElement(element.current, printTitle);
  }

  return (
    <article className="smarter-report-document" ref={element} aria-label={heading}>
      <header className="smarter-report-header">
        <div>
          <h3 className="smarter-report-title">{heading}</h3>
          {details}
        </div>
        <button type="button" className={`btn btn-sm btn-primary ${NO_PRINT_CLASS}`} onClick={print}>
          <i className="bi bi-printer me-2" aria-hidden="true" />
          {gettext("Print")}
        </button>
      </header>
      {children}
    </article>
  );
}
