/**
 * <smarter-chat>: the custom element of the embed script. It renders a Smarter chat in its own shadow root, with the
 * embed's css, so that the website's css can't change the chat, and the chat's css can't change the website.
 *
 * ```html
 * <smarter-chat chatbot="https://support.3141-5926-5359.api.example.com/" height="600px"></smarter-chat>
 * ```
 *
 * Its attributes are the options in options.ts. It is "inline" unless its mode attribute says "launcher". It renders
 * again when an attribute changes, and unmounts the chat when it leaves the page. Page scripts can open(), close()
 * and toggle() a launcher, which dispatches a "smarter-chat-toggle" event, with detail.open, when it opens or closes.
 *
 * For an LLMClient that recognizes the page's signed-in users, set its getUserToken property to a function that returns
 * the user's token, and call restart() when the user signs in, signs out or changes.
 */
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

import { loggerPrefix } from "@/const";
import type { UserTokenGetter } from "@/types";
import { applyCss, embedCss, hoistFontFaces } from "./css";
import EmbedApp from "./EmbedApp";
import { OPTION_ATTRIBUTES, parseOptions, type EmbedOptionsResult } from "./options";

export const ELEMENT_NAME = "smarter-chat";
export const TOGGLE_EVENT = "smarter-chat-toggle";

export class SmarterChatElement extends HTMLElement {
  static observedAttributes = [...OPTION_ATTRIBUTES];

  #root: Root | null = null;
  #container: HTMLDivElement | null = null;
  #open: boolean | null = null;
  #lastError: string | null = null;
  #getUserToken: UserTokenGetter | null = null;
  #generation = 0;

  /** The element's options, from its attributes. */
  get options(): EmbedOptionsResult {
    return parseOptions((name) => this.getAttribute(name), "inline");
  }

  /** Whether the launcher is open. */
  get isOpen(): boolean {
    return this.#open ?? this.options.options?.open ?? false;
  }

  /** Returns the token of the page's signed-in user, or null if nobody is signed in. See UserTokenGetter. */
  get getUserToken(): UserTokenGetter | null {
    return this.#getUserToken;
  }

  set getUserToken(getter: UserTokenGetter | null | undefined) {
    this.#getUserToken = typeof getter === "function" ? getter : null;
    this.#render();
  }

  connectedCallback(): void {
    // a page may set the property before this script defines the element. The value is then the object's own, and hides
    // the accessors above, until it is set again.
    if (Object.hasOwn(this, "getUserToken")) {
      const getter = this.getUserToken;
      delete (this as { getUserToken?: unknown }).getUserToken;
      this.getUserToken = getter;
    }
    let shadow = this.shadowRoot;
    if (!shadow) {
      shadow = this.attachShadow({ mode: "open" });
      const css = embedCss();
      applyCss(shadow, css);
      hoistFontFaces(css, this.ownerDocument);
    }
    this.#container = this.ownerDocument.createElement("div");
    shadow.append(this.#container);
    this.#root = createRoot(this.#container);
    this.#render();
  }

  disconnectedCallback(): void {
    this.#root?.unmount();
    this.#root = null;
    this.#container?.remove();
    this.#container = null;
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  open(): void {
    this.#setOpen(true);
  }

  close(): void {
    this.#setOpen(false);
  }

  toggle(): void {
    this.#setOpen(!this.isOpen);
  }

  /** Loads the chat again, e.g. after the page's user signed in or out, whose own chat session it then shows. */
  restart(): void {
    this.#generation += 1;
    this.#render();
  }

  #setOpen(open: boolean): void {
    if (open === this.isOpen) return;
    this.#open = open;
    this.#render();
    this.dispatchEvent(new CustomEvent(TOGGLE_EVENT, { detail: { open }, bubbles: true, composed: true }));
  }

  #render(): void {
    if (!this.#root) return;
    const { options, error } = this.options;
    if (!options) {
      // once per error, rather than on every attribute change.
      if (error !== this.#lastError) console.error(`${loggerPrefix} <${ELEMENT_NAME}>: ${error}`);
      this.#lastError = error;
      this.#root.render(null);
      return;
    }
    this.#lastError = null;
    this.#root.render(
      createElement(EmbedApp, {
        options,
        open: this.isOpen,
        onOpenChange: (open: boolean) => this.#setOpen(open),
        getUserToken: this.#getUserToken,
        generation: this.#generation,
      }),
    );
  }
}

/** Defines <smarter-chat>, unless the page already has, e.g. with another copy of the embed script. */
export function defineElement(registry: CustomElementRegistry = customElements): void {
  if (!registry.get(ELEMENT_NAME)) registry.define(ELEMENT_NAME, SmarterChatElement);
}
