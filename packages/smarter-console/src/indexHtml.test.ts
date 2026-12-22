/**
 * The console's page, index.html, which Django serves at the console's paths. See
 * smarter.apps.backoffice.dashboard.views.console_app.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { fontPreloads, nonBlockingStylesheets } from "../vite.config";
import { INACTIVE_PATH, LOGIN_PATH } from "@/lib/const";

const html = fs.readFileSync(path.resolve(import.meta.dirname, "..", "index.html"), "utf-8");

/** The pattern of the sign-in pages' paths, from index.html's inline script, which silences their splash. */
function signInPattern(): RegExp {
  const literal = /var signIn =\s*\/(.+)\/;/.exec(html);
  if (!literal) throw new Error("index.html's inline script has no signIn pattern.");
  return new RegExp(literal[1]);
}

/** The body of index.html's inline script that switches the stylesheets on. */
function stylesheetScript(): string {
  const scripts = html.match(/<script>[\s\S]*?<\/script>/g) ?? [];
  const script = scripts.find((candidate) => candidate.includes('hasAttribute("data-smarter-style")'));
  if (!script) throw new Error("index.html has no inline script for its stylesheets.");
  return script.replace(/^<script>/, "").replace(/<\/script>$/, "");
}

/** A stylesheet link that loads without holding back the first paint, as index.html has them. */
function stylesheet(doc: Document): HTMLLinkElement {
  const link = doc.createElement("link");
  link.rel = "stylesheet";
  link.media = "print";
  link.setAttribute("data-smarter-style", "");
  doc.head.append(link);
  return link;
}

describe("index.html", () => {
  it("loads the translation catalog before the console's own script", () => {
    // @smarter/common's gettext() reads window.django, which /jsi18n/ defines.
    const catalog = html.indexOf('src="/jsi18n/"');
    const app = html.indexOf('src="/src/main.tsx"');
    expect(catalog).toBeGreaterThan(-1);
    expect(app).toBeGreaterThan(catalog);
  });

  it("sets the theme's mode before the theme's stylesheets", () => {
    // the theme defines its colors and layout variables under [data-bs-theme=light] and [data-bs-theme=dark].
    const mode = html.indexOf('setAttribute("data-bs-theme"');
    const theme = html.indexOf("style.bundle.css");
    expect(mode).toBeGreaterThan(-1);
    expect(theme).toBeGreaterThan(mode);
  });

  it("links the platform's icons from the backend's static files", () => {
    // as the backend's templates/base.html does: Vite's dev server proxies /static/, and the backend rewrites it.
    expect(html).toContain('<link rel="icon" href="/static/images/logo/favicon.ico" />');
    expect(html).toContain('href="/static/images/logo/apple-touch-icon.png"');
  });

  it("links the web app manifest from the platform's own origin, never the static files' CDN", () => {
    // the backend rewrites /static/ to the CDN's url, and a manifest on another origin loses its start_url.
    expect(html).toContain('<link rel="manifest" href="/site.webmanifest" />');
    expect(html).not.toContain("/static/site.webmanifest");
  });

  it("paints a splash from the page alone, before anything else loads", () => {
    // the splash comes first in the body, and its style is inline: no image, font or script of its own.
    const body = html.slice(html.indexOf("<body>"));
    expect(body.indexOf('id="smarter-splash"')).toBeLessThan(body.indexOf('id="smarter-console-root"'));
    expect(html).toContain("#smarter-splash {");
    // no stylesheet holds back the first paint: each loads as print, then all, and src/lib/splash.ts waits for it.
    const stylesheets = html.match(/<link[^>]*rel="stylesheet"[^>]*>/gs) ?? [];
    expect(stylesheets).toHaveLength(2);
    for (const link of stylesheets) {
      expect(link).toContain('media="print"');
      expect(link).toContain("data-smarter-style");
      // no inline event handler: a Content Security Policy can't allow one by its nonce.
      expect(link).not.toMatch(/\son(load|error)=/);
    }
    // the script that switches them on comes before the first of them.
    expect(html.indexOf('document.addEventListener("load"')).toBeLessThan(html.indexOf("data-smarter-style\n"));
    // the tagline, and the light that sweeps across the splash, wait 1.5 seconds, after a fast network's splash has
    // gone; with reduced motion, nothing sweeps.
    expect(html).toContain("animation: smarter-splash-reveal 500ms ease 1500ms forwards;");
    expect(html).toContain("animation: smarter-splash-sweep 2.4s ease-in-out 1500ms infinite;");
    expect(html).toMatch(/prefers-reduced-motion: reduce[\s\S]*#smarter-splash::before \{\s*animation: none;/);
    // the console stays hidden under the splash until the splash starts to fade.
    expect(html).toContain("#smarter-splash:not(.smarter-splash-done) ~ #smarter-console-root {");
    // nor slides into place: the theme's layout transitions wait for the splash too.
    expect(html).toMatch(
      /#smarter-splash:not\(\.smarter-splash-done\) ~ #smarter-console-root \* \{\s*transition: none !important;/,
    );
    // the translations' script is deferred, so it doesn't either.
    expect(html).toContain('<script defer src="/jsi18n/"></script>');
  });

  it("makes the build's own stylesheet load without holding back the splash", () => {
    const plugin = nonBlockingStylesheets();
    const transform = plugin.transformIndexHtml as { handler: (html: string) => string };
    const built = transform.handler('<link rel="stylesheet" crossorigin href="/static/assets/index-abc.css">');
    expect(built).toBe(
      '<link rel="stylesheet" crossorigin href="/static/assets/index-abc.css" media="print" data-smarter-style>',
    );
  });

  it("switches each stylesheet on once it has loaded, and marks it loaded, or failed", () => {
    const doc = document.implementation.createHTMLDocument("index.html");
    // runs the inline script against this document, as the browser runs it against the page.
    const run = new Function("document", "HTMLLinkElement", stylesheetScript());
    run(doc, HTMLLinkElement);
    const loadedLink = stylesheet(doc);
    const failedLink = stylesheet(doc);
    const otherLink = doc.createElement("link");
    otherLink.media = "print";
    doc.head.append(otherLink);

    loadedLink.dispatchEvent(new Event("load"));
    failedLink.dispatchEvent(new Event("error"));
    otherLink.dispatchEvent(new Event("load"));

    expect(loadedLink.media).toBe("all");
    expect(loadedLink.dataset.loaded).toBe("1");
    expect(failedLink.media).toBe("print");
    expect(failedLink.dataset.loaded).toBe("1");
    expect(otherLink.media).toBe("print");
    expect(otherLink.dataset.loaded).toBeUndefined();
  });

  it("preloads Inter from the console's own build, not Google Fonts", () => {
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");
    expect(html).toMatch(
      /<link\s+rel="preload"\s+as="font"\s+type="font\/woff2"\s+crossorigin\s+href="@fontsource-variable\/inter\/files\/inter-latin-wght-normal\.woff2"/,
    );
  });

  it("points a font's preload at the font's hashed asset in the build", () => {
    const plugin = fontPreloads();
    const configResolved = plugin.configResolved as (config: { base: string }) => void;
    configResolved({ base: "/static/react/@smarter/console/" });
    const transform = plugin.transformIndexHtml as {
      handler: (html: string, context: { bundle?: Record<string, unknown> }) => string;
    };
    const page = '<link rel="preload" as="font" type="font/woff2" crossorigin href="pkg/files/inter-latin.woff2" />';
    const built = transform.handler(page, { bundle: { "assets/inter-latin-Ab_1.woff2": {}, "assets/x.js": {} } });
    expect(built).toBe(
      '<link rel="preload" as="font" type="font/woff2" crossorigin href="/static/react/@smarter/console/assets/inter-latin-Ab_1.woff2">',
    );
    // without the font in the build, e.g. on the dev server, the preload is removed rather than left to fail.
    expect(transform.handler(page, {})).toBe("");
  });

  it("hides a silent splash", () => {
    expect(html).toMatch(/#smarter-splash\.smarter-splash-silent \{\s*visibility: hidden;/);
  });

  it.each([
    LOGIN_PATH,
    "/register",
    "/password-reset-request",
    "/password-reset-link/MQ/abc-123/",
    "/account/activate/MQ/abc-123/",
    INACTIVE_PATH,
    "/account/already-associated",
  ])("silences the splash on the sign-in page %s", (page) => {
    expect(signInPattern().test(page)).toBe(true);
  });

  it.each(["/", "/dashboard", "/login-history", "/registered", "/docs/manifests", "/account/profile"])(
    "shows the splash on %s",
    (page) => {
      expect(signInPattern().test(page)).toBe(false);
    },
  );

  it("has the root element that main.tsx mounts the console in", () => {
    expect(html).toContain('id="smarter-console-root"');
  });
});
