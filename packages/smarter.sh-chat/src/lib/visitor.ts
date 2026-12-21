/**
 * The visitor's random id, which the chat sends as the X-Smarter-Visitor header once the page says, with the
 * profileConsent prop, that the person agreed to let the LLMClient learn what they like. See
 * https://docs.smarter.sh/smarter-resources/smarter-llmclient.html#visitor-profiles.
 *
 * The id is 32 random hexadecimal digits, kept in a cookie of the page's site (path "/"), so that the visitor has one
 * profile on every page of it. The platform stores only a keyed hash of it. After the visitor asks the LLMClient to
 * forget them, the chat replaces it, so that the next request can't start the forgotten profile again.
 */
import { getCookie, setCookie } from "@/lib/cookie";
import type { CookieMeta } from "@/types";

/** The request header that carries the visitor's id. */
export const VISITOR_HEADER = "X-Smarter-Visitor";

/** A visitor's id, as the platform accepts it: 16 to 128 letters, digits, underscores and hyphens. */
export const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

/** A new random id: 16 random bytes, as 32 hexadecimal digits. */
export function newVisitorId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const digits = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return digits.join("");
}

/** The visitor's id from the cookie, or a new one, which is saved in the cookie, if it has none, or none of this form. */
export function visitorIdOf(cookie: CookieMeta): string {
  const saved = getCookie(cookie);
  if (saved && VISITOR_ID_PATTERN.test(saved)) return saved;
  return replaceVisitorId(cookie);
}

/** Replaces the visitor's id with a new one, in the cookie, and returns it. */
export function replaceVisitorId(cookie: CookieMeta): string {
  const visitorId = newVisitorId();
  setCookie(cookie, visitorId);
  return visitorId;
}
