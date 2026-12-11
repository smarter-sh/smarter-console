/**
 * Printing a usage report (see ./UsageReports): the report's element alone, in a hidden iframe, so that the page
 * around it, the console's sidebar and the detail's modal, isn't printed.
 */

/** The class of the parts of a report that aren't printed, e.g. its buttons. */
export const NO_PRINT_CLASS = "smarter-report-no-print";

/** The theme's colors that the report's chart uses, which the iframe doesn't inherit. */
const THEME_VARIABLES = ["--bs-primary", "--bs-gray-100", "--bs-gray-200", "--bs-gray-300", "--bs-gray-600"];

/** The printed page's style: plain tables, and no buttons. */
const PRINT_CSS = `
body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 11pt; color: #000; margin: 0; }
h3, h4 { margin: 0.8em 0 0.4em; }
table { border-collapse: collapse; width: 100%; margin-bottom: 1em; }
th, td { border-bottom: 1px solid #ccc; padding: 4px 6px; text-align: left; }
tfoot th, tfoot td { font-weight: bold; border-top: 2px solid #000; }
section, figure { break-inside: avoid; margin: 0 0 1em; }
section { border: 1px solid #999; border-radius: 6px; padding: 0 8px 4px; }
.text-end { text-align: right; }
.${NO_PRINT_CLASS} { display: none !important; }
.btn-link { border: 0; background: none; padding: 0; font: inherit; color: inherit; text-align: inherit; }
`;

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
  style.textContent = `${themeCss()}\n${PRINT_CSS}`;
  frameDocument.head.appendChild(style);
  frameDocument.body.innerHTML = element.outerHTML;
  frameWindow.addEventListener("afterprint", () => frame.remove());
  frameWindow.focus();
  frameWindow.print();
}
