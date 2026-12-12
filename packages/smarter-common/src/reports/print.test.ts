import { afterEach, describe, expect, it, vi } from "vitest";

import { NO_PRINT_CLASS, printElement } from "./print";

/** Replaces the iframes' windows with ones that only record what they print, and how. */
function mockPrinting(): { body: string; css: string }[] {
  const printed: { body: string; css: string }[] = [];
  vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockImplementation(function (this: HTMLIFrameElement) {
    const frameWindow = this.ownerDocument.defaultView!;
    return Object.assign(Object.create(frameWindow), {
      focus: () => {},
      print: () => {
        const { body, head } = this.contentDocument!;
        printed.push({ body: body.innerHTML, css: head.textContent ?? "" });
      },
      addEventListener: (type: string, listener: () => void) => {
        if (type === "afterprint") queueMicrotask(listener);
      },
    }) as Window;
  });
  return printed;
}

describe("printElement", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints the element alone, in an iframe that it removes after printing", () => {
    document.documentElement.style.setProperty("--bs-primary", "#1b84ff");
    const element = document.createElement("article");
    element.innerHTML = `<h3>Usage by period</h3><button class="${NO_PRINT_CLASS}">Print</button>`;
    const printed = mockPrinting();
    printElement(element, "first_example — Usage by period");
    expect(printed.map((page) => page.body)).toEqual([element.outerHTML]);
    const frame = document.querySelector("iframe");
    expect(frame?.contentDocument?.title).toBe("first_example — Usage by period");
    expect(frame?.contentDocument?.head.textContent).toContain("--bs-primary: #1b84ff;");
    expect(frame?.contentDocument?.head.textContent).toContain(`.${NO_PRINT_CLASS} { display: none !important; }`);
    // a long table breaks between its rows, and the chart fits the paper
    expect(frame?.contentDocument?.head.textContent).toContain("tr { break-inside: avoid; }");
    expect(frame?.contentDocument?.head.textContent).toContain(".recharts-wrapper > svg");
    return Promise.resolve().then(() => expect(document.querySelector("iframe")).toBeNull());
  });

  it("prints a report with a wide table in landscape", () => {
    const printed = mockPrinting();
    for (const columns of [8, 9]) {
      const element = document.createElement("article");
      element.innerHTML = `<table><thead><tr>${"<th>Cost</th>".repeat(columns)}</tr></thead></table>`;
      printElement(element, "Budgets");
    }
    expect(printed.map((page) => page.css.includes("size: landscape"))).toEqual([false, true]);
  });

  it("breaks only the words that are too long to keep whole", () => {
    const printed = mockPrinting();
    const element = document.createElement("article");
    element.innerHTML =
      "<table><tbody><tr><th>stackademy_accounting</th><td>Monthly</td><td>Acme Corporation</td></tr></tbody></table>";
    printElement(element, "Budgets");
    expect(printed[0].body).toContain('<th class="smarter-report-long-word">stackademy_accounting</th>');
    expect(printed[0].body).toContain("<td>Monthly</td><td>Acme Corporation</td>");
    // the console's own page is left as it is
    expect(element.querySelector(".smarter-report-long-word")).toBeNull();
  });

  it("gives up without an iframe window", () => {
    vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockReturnValue(null);
    printElement(document.createElement("div"), "title");
    expect(document.querySelector("iframe")).toBeNull();
  });
});
