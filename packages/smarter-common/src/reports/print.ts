/**
 * Printing a usage report (see ./UsageReports): the report's element alone, in a hidden iframe, so that the page
 * around it, the console's sidebar and the detail's modal, isn't printed.
 */

/** The class of the parts of a report that aren't printed, e.g. its buttons. */
export const NO_PRINT_CLASS = "smarter-report-no-print";

/** The theme's colors that the report's chart uses, which the iframe doesn't inherit. */
const THEME_VARIABLES = ["--bs-primary", "--bs-gray-100", "--bs-gray-200", "--bs-gray-300", "--bs-gray-600"];

/** The class of a cell with a word so long, e.g. a resource's name, that it may break anywhere to fit the page. */
const LONG_WORD_CLASS = "smarter-report-long-word";

/** The most characters of a word that is never broken, e.g. "Monthly". */
const WHOLE_WORD_LENGTH = 12;

/**
 * The printed page's style: plain tables, and no buttons. A long table breaks between its rows, and repeats its header
 * on each page. The chart, whose size is that of the console's page, is scaled to the paper.
 */
const PRINT_CSS = `
body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 11pt; color: #000; margin: 0; }
h3, h4 { margin: 0.8em 0 0.4em; }
h3, h4 { break-after: avoid; }
table { border-collapse: collapse; width: 100%; margin-bottom: 1em; font-size: 9pt; }
thead { display: table-header-group; }
tfoot { display: table-row-group; }
tr { break-inside: avoid; }
th, td { border-bottom: 1px solid #ccc; padding: 4px 6px; text-align: left; }
.${LONG_WORD_CLASS} { overflow-wrap: anywhere; }
td.text-end { white-space: nowrap; }
td.smarter-report-wraps { min-width: 10em; }
tfoot th, tfoot td { font-weight: bold; border-top: 2px solid #000; }
section, figure { margin: 0 0 1em; }
figure { break-inside: avoid; }
.smarter-report-card { border: 1px solid #999; border-radius: 6px; padding: 0 8px 4px; }
.smarter-report-summary { display: flex; flex-wrap: wrap; gap: 0.5em 2em; margin: 1em 0; break-inside: avoid; }
.smarter-report-stat { display: flex; flex-direction: column; }
.smarter-report-stat-value { font-size: 14pt; font-weight: bold; }
.smarter-report-stat-label, .smarter-report-muted { font-size: 9pt; }
.alert { margin: 0.5em 0; }
dl > div { display: flex; gap: 0.5em; }
dt { font-weight: bold; }
dd { margin: 0; }
.recharts-responsive-container, .recharts-responsive-container > div, .recharts-wrapper, .recharts-wrapper > svg {
  width: 100% !important; height: auto !important; max-height: none !important;
}
.text-end { text-align: right; }
.${NO_PRINT_CLASS} { display: none !important; }
.btn-link { border: 0; background: none; padding: 0; font: inherit; color: inherit; text-align: inherit; }
`;

/** The most columns of a table that fit on a page in portrait. */
const PORTRAIT_COLUMNS = 8;

/** The style of a report with a table too wide for a page in portrait, which is printed in landscape. */
const LANDSCAPE_CSS = "@page { size: landscape; }";

/** Whether one of a report's tables has more columns than fit on a page in portrait. */
function isWide(element: HTMLElement): boolean {
  const headers = Array.from(element.querySelectorAll("thead tr"));
  return headers.some((header) => header.children.length > PORTRAIT_COLUMNS);
}

/** Marks the cells whose words are too long to keep whole, so that a wide table fits the page. */
function markLongWords(body: HTMLElement): void {
  for (const cell of Array.from(body.querySelectorAll("td, tbody th"))) {
    const words = (cell.textContent ?? "").split(/\s+/);
    if (words.some((word) => word.length > WHOLE_WORD_LENGTH)) cell.classList.add(LONG_WORD_CLASS);
  }
}

/** The theme's colors, from the console's page, as a :root rule. */
function themeCss(): string {
  const style = getComputedStyle(document.documentElement);
  const declarations: string[] = [];
  for (const name of THEME_VARIABLES) {
    const value = style.getPropertyValue(name).trim();
    if (value) declarations.push(`${name}: ${value};`);
  }
  return `:root { ${declarations.join(" ")} }`;
}

/**
 * Prints an element alone.
 *
 * @param element - The report's element.
 * @param title - The printed document's title, which the browser offers as the PDF's file name.
 */
export function printElement(element: HTMLElement, title: string): void {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.position = "fixed";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  document.body.appendChild(frame);
  const frameWindow = frame.contentWindow;
  const frameDocument = frame.contentDocument;
  if (!frameWindow || !frameDocument) {
    frame.remove();
    return;
  }
  frameDocument.title = title;
  const style = frameDocument.createElement("style");
  const rules = [themeCss(), PRINT_CSS];
  if (isWide(element)) rules.push(LANDSCAPE_CSS);
  style.textContent = rules.join("\n");
  frameDocument.head.appendChild(style);
  frameDocument.body.innerHTML = element.outerHTML;
  markLongWords(frameDocument.body);
  frameWindow.addEventListener("afterprint", () => frame.remove());
  frameWindow.focus();
  frameWindow.print();
}
