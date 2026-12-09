import { afterEach, describe, expect, it, vi } from "vitest";

import { NO_PRINT_CLASS, printElement } from "./print";

describe("printElement", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints the element alone, in an iframe that it removes after printing", () => {
    document.documentElement.style.setProperty("--bs-primary", "#1b84ff");
    const element = document.createElement("article");
    element.innerHTML = `<h3>Usage by period</h3><button class="${NO_PRINT_CLASS}">Print</button>`;
    const printed: string[] = [];
    vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockImplementation(function (
      this: HTMLIFrameElement,
    ) {
      const frameWindow = this.ownerDocument.defaultView!;
      return Object.assign(Object.create(frameWindow), {
        focus: () => {},
        print: () => printed.push(this.contentDocument!.body.innerHTML),
        addEventListener: (type: string, listener: () => void) => {
          if (type === "afterprint") queueMicrotask(listener);
        },
      }) as Window;
    });
    printElement(element, "first_example — Usage by period");
    expect(printed).toEqual([element.outerHTML]);
    const frame = document.querySelector("iframe");
    expect(frame?.contentDocument?.title).toBe("first_example — Usage by period");
    expect(frame?.contentDocument?.head.textContent).toContain("--bs-primary: #1b84ff;");
    expect(frame?.contentDocument?.head.textContent).toContain(`.${NO_PRINT_CLASS} { display: none !important; }`);
    return Promise.resolve().then(() => expect(document.querySelector("iframe")).toBeNull());
  });

  it("gives up without an iframe window", () => {
    vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockReturnValue(null);
    printElement(document.createElement("div"), "title");
    expect(document.querySelector("iframe")).toBeNull();
  });
});
