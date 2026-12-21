import { afterEach, describe, expect, it } from "vitest";

import { cookieMetaFactory, getCookie, setCookie } from "@/lib/cookie";
import { VISITOR_ID_PATTERN, newVisitorId, replaceVisitorId, visitorIdOf } from "@/lib/visitor";

const cookie = cookieMetaFactory("smarter_visitor", 60_000, "localhost", null, "/");

describe("the visitor's id", () => {
  afterEach(() => setCookie(cookie, ""));

  it("is 32 random hexadecimal digits, as the platform accepts", () => {
    const first = newVisitorId();
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(first).toMatch(VISITOR_ID_PATTERN);
    expect(newVisitorId()).not.toBe(first);
  });

  it("is made once, and kept in the cookie", () => {
    const visitorId = visitorIdOf(cookie);
    expect(getCookie(cookie)).toBe(visitorId);
    expect(visitorIdOf(cookie)).toBe(visitorId);
  });

  it("replaces a cookie's value that isn't an id", () => {
    setCookie(cookie, "not an id");
    const visitorId = visitorIdOf(cookie);
    expect(visitorId).toMatch(VISITOR_ID_PATTERN);
    expect(getCookie(cookie)).toBe(visitorId);
  });

  it("is replaced after the visitor is forgotten", () => {
    const visitorId = visitorIdOf(cookie);
    const renewed = replaceVisitorId(cookie);
    expect(renewed).not.toBe(visitorId);
    expect(visitorIdOf(cookie)).toBe(renewed);
  });
});
