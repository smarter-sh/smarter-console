/**
 * The LLMClient's configuration, which includes the chat session's history: fetching it, and fetching it again.
 *
 * It also holds what every request to the platform needs: the cookies' names, the request's context, and the chat's
 * session and user.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  DEFAULT_COOKIE_EXPIRATION,
  VISITOR_COOKIE_EXPIRATION,
  VISITOR_COOKIE_NAME,
  loggerPrefix,
  projectName,
  projectVersion,
} from "@/const";
import { fetchConfig, saveConfigCookies } from "@/lib/api";
import { cookieMetaFactory, setCookie } from "@/lib/cookie";
import { replaceVisitorId, visitorIdOf } from "@/lib/visitor";
import type { ChatConfig, ChatCookies, ClientContext, SmarterChatProps } from "@/types";

export function useConfiguration({
  apiUrl,
  apiKey = null,
  getUserToken = null,
  fetch: pageFetch = null,
  profileConsent = false,
  csrfCookieName = "csrftoken",
  csrftoken = null,
  debugCookieName = "debug",
  debugCookieExpiration = DEFAULT_COOKIE_EXPIRATION,
  debugMode = false,
  sessionCookieName = "session_key",
  sessionCookieExpiration = DEFAULT_COOKIE_EXPIRATION,
  sessionKey: pageSessionKey = null,
  cookiePath = null,
  cookieDomain = "",
  smarterRequestId = "",
  verbose = false,
  reloadKey,
  onConfig,
}: SmarterChatProps) {
  const [config, setConfig] = useState<ChatConfig | null>(null);
  // whether the configuration's diagnostic parts are current: fetched with verbose, and since the last prompt.
  const [configVerbose, setConfigVerbose] = useState(false);
  // the latest configuration request. An earlier one's response, which arrives later, is ignored.
  const configRequest = useRef(0);
  // the session that the platform gave the chat, for its LLMClient's api url, which every later request sends, and the
  // page's signed-in user, whose session it is.
  const chatSession = useRef<{ apiUrl: string; sessionKey: string; user: string | null } | null>(null);
  // the page's latest getUserToken, which may be a new function each time the page renders.
  const userTokenGetter = useRef(getUserToken);
  useLayoutEffect(() => {
    userTokenGetter.current = getUserToken;
  }, [getUserToken]);
  const hasUsers = !!getUserToken;
  // likewise, the page's latest fetch.
  const latestFetch = useRef(pageFetch);
  useLayoutEffect(() => {
    latestFetch.current = pageFetch;
  }, [pageFetch]);
  const hasFetch = !!pageFetch;

  // the path of the page that the chat opened on. In a single-page app, a configuration that arrives after the user
  // has left for another page must still save its cookie for the chat's page, not for the one in the address bar.
  const [pagePath] = useState(() => window.location.pathname);
  const sessionCookiePath = cookiePath || pagePath;
  const cookies: ChatCookies = useMemo(
    () => ({
      // Django's CSRF cookie. Read, never set.
      csrfCookie: cookieMetaFactory(csrfCookieName, null, cookieDomain, csrftoken),
      // the chat session's key, per page path (or cookiePath), so that each LLMClient has its own chat session.
      // A session that the page chose is the cookie's preset value.
      sessionCookie: cookieMetaFactory(
        sessionCookieName,
        sessionCookieExpiration,
        cookieDomain,
        pageSessionKey,
        sessionCookiePath,
      ),
      debugCookie: cookieMetaFactory(debugCookieName, debugCookieExpiration, cookieDomain, null, sessionCookiePath),
      // the visitor's id, for the whole site, so that they have one profile on every page of it.
      visitorCookie: cookieMetaFactory(VISITOR_COOKIE_NAME, VISITOR_COOKIE_EXPIRATION, cookieDomain, null, "/"),
    }),
    [
      csrfCookieName,
      csrftoken,
      cookieDomain,
      sessionCookieName,
      sessionCookieExpiration,
      pageSessionKey,
      sessionCookiePath,
      debugCookieName,
      debugCookieExpiration,
    ],
  );
  // the visitor's id, only while the page says that they agreed to a profile. Without consent, the chat neither sends
  // nor makes one. A page that asks after the chat opened passes profileConsent then, and the id starts with it.
  const [visitorId, setVisitorId] = useState<string | null>(() =>
    profileConsent ? visitorIdOf(cookies.visitorCookie) : null,
  );
  // React's way to adjust state when a prop changes: compare it with its value at the last render, during this one.
  // See https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes.
  const [consentAtLastRender, setConsentAtLastRender] = useState(profileConsent);
  if (profileConsent !== consentAtLastRender) {
    setConsentAtLastRender(profileConsent);
    setVisitorId(profileConsent ? visitorIdOf(cookies.visitorCookie) : null);
  }
  const context: ClientContext = useMemo(
    () => ({
      smarterClient: projectName,
      smarterClientVersion: projectVersion,
      smarterRequestId,
      apiKey,
      getUserToken: hasUsers ? (options) => userTokenGetter.current?.(options) ?? null : null,
      visitorId,
      fetch: hasFetch ? (input, init) => (latestFetch.current ?? globalThis.fetch)(input, init) : null,
    }),
    [smarterRequestId, apiKey, hasUsers, visitorId, hasFetch],
  );
  const debug = useCallback(
    (...args: unknown[]) => {
      if (debugMode || config?.debug_mode) console.log(loggerPrefix, ...args);
    },
    [debugMode, config?.debug_mode],
  );

  /**
   * (Re)loads the configuration, which includes the chat session's history, and, with verbose, its diagnostic parts.
   * With newSession, it is a new session's, even if the signed-in user has another one.
   */
  const refreshConfig = useCallback(
    async (newSession = false) => {
      const request = ++configRequest.current;
      // a refresh keeps the chat's session. Only the first configuration, and a new chat's, resume the cookie's.
      const current = chatSession.current;
      const sessionKey = current?.apiUrl === apiUrl ? current.sessionKey : null;
      const { config: newConfig, user } = await fetchConfig(apiUrl, cookies, context, verbose, sessionKey, newSession);
      if (request === configRequest.current) {
        // only the configuration that the chat keeps names the session in the cookie. An earlier request's, which
        // started a session of its own, e.g. React's second mount in development, would otherwise overwrite it when
        // its response arrives last, and the chat would resume that empty session on the next visit.
        saveConfigCookies(cookies, newConfig);
        chatSession.current = { apiUrl, sessionKey: newConfig.session_key, user };
        setConfig(newConfig);
        setConfigVerbose(verbose);
      }
      return newConfig;
    },
    [apiUrl, cookies, context, verbose],
  );

  useEffect(() => {
    // the page asks for the configuration's diagnostic parts: fetch them, unless they're current.
    if (!verbose || !config || configVerbose) return;
    refreshConfig().catch((error) => console.error(`${loggerPrefix} Failed to refresh:`, error));
  }, [verbose, config, configVerbose, refreshConfig]);

  // the page asks for the configuration again, e.g. after it changed the LLMClient's manifest.
  const previousReloadKey = useRef(reloadKey);
  useEffect(() => {
    if (reloadKey === previousReloadKey.current) return;
    previousReloadKey.current = reloadKey;
    refreshConfig().catch((error) => console.error(`${loggerPrefix} Failed to refresh:`, error));
  }, [reloadKey, refreshConfig]);

  // the page follows the configuration.
  useEffect(() => {
    if (config) onConfig?.(config);
  }, [config, onConfig]);

  /** The page's signed-in user, whose session the chat's is, or null in an anonymous session. */
  const sessionUser = () => chatSession.current?.user ?? null;

  /** Leaves the session and its configuration, so that the next one is another session's. */
  const leaveSession = () => {
    chatSession.current = null;
    setConfig(null);
  };

  /** Leaves the session for good: the page's next visit won't resume it either. */
  const endSession = () => {
    setCookie(cookies.sessionCookie, "");
    leaveSession();
  };

  /** Notes that a prompt changed the session's history, whose diagnostic parts are fetched when the page next asks. */
  const markStale = () => setConfigVerbose(false);

  /** Replaces the visitor's id after the LLMClient forgot them, so that their next request starts a new profile. */
  const renewVisitorId = () => {
    if (!profileConsent) return;
    setVisitorId(replaceVisitorId(cookies.visitorCookie));
  };

  return {
    apiUrl,
    config,
    cookies,
    context,
    debug,
    refreshConfig,
    sessionUser,
    leaveSession,
    endSession,
    markStale,
    profileConsent,
    renewVisitorId,
  };
}

export type Configuration = ReturnType<typeof useConfiguration>;
