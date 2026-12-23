/**
 * Prompt Component
 *
 * Provides a UI for sending a provider's native API request through a Smarter Proxy. Features include:
 * - Proxy, path and template selection: the path is one of the Proxy's allowed paths, or any path that
 *   the user types, and the template is written in the native shape of the path's api (OpenAI's chat
 *   completions, Anthropic's Messages, Cohere's v2 Chat or Gemini's generateContent: see apiFamilies.ts in @smarter/common)
 * - Display of the provider's endpoint, and of the request's method: GET without a body, POST with one
 * - Monaco-based JSON editor for composing request payloads
 * - Editor toolbar for common actions
 * - SEND button that sends the request and displays the provider's response
 * - a Server Logs tab, with the server logs of the request that was sent last, while server
 *   logs are enabled (logStreamUrl). Each request has its own X-Smarter-RequestId, and the tab
 *   streams the logs that it tagged.
 *
 * Requests go to the session's passthrough api, sessionContext.ApiUrl, as <ApiUrl><proxy name>/<path>,
 * with the session's cookie and CSRF token: see smarter.apps.backoffice.proxy.api.web.passthrough.
 * The API response is rendered by the Response component below the editor.
 *
 * Dependencies:
 * - @monaco-editor/react — code editor
 * - @smarter/serverlogs — the Server Logs tab's log viewer and log stream
 * - @/components/Toolbar, ProxySelector, TemplateSelector, Response — UI components
 * - ./templates, and @smarter/common's apiFamilies — request templates, in each api's native shape
 */
import { useEffect, useEffectEvent, useState } from "react";
import type * as monaco from "monaco-editor";

import { familyOfPath, fetchDjangoUrl, getDjangoUrl, gettext, requestPaths, requestTarget } from "@smarter/common";
import type { SessionContext } from "@smarter/common";
import { ServerLogs, logStreamUrlForRequest, newRequestId, useLogStream } from "@smarter/serverlogs";

import { loggerPrefix } from "../../const";
import getPromptTemplate from "./templates";
import fetchProxies, { type Proxy } from "../Proxies";
import LLMProviderPassthroughResponse from "../LLMProviderPassthroughResponse";
import type { PassthroughResponse } from "../LLMProviderPassthroughResponse/summary";
import LLMProviderPassthroughRequest from "../LLMProviderPassthroughRequest";

import "./styles.css";

interface PromptProps {
  sessionContext: SessionContext;
  defaultTemplateId: number;
  /** The url of the Proxy list api, whose Proxies the user may use. */
  proxiesApiUrl: string;
  /** The server log stream's url, or empty while server logs are disabled: then there is no Server Logs tab. */
  logStreamUrl?: string;
}

type PromptTab = "request" | "response" | "logs";

/** The Proxy to start with: the first active one that offers a path with a template, else the first active one. */
function defaultProxy(proxies: Proxy[]): Proxy | null {
  const active = proxies.filter((proxy) => proxy.isActive);
  for (const proxy of active) {
    const firstPath = requestPaths(proxy)[0] ?? "";
    if (familyOfPath(firstPath)) {
      return proxy;
    }
  }
  return active[0] ?? null;
}

function Prompt({ sessionContext, defaultTemplateId, proxiesApiUrl, logStreamUrl = "" }: PromptProps) {
  // UI state
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [apiResponse, setApiResponse] = useState<PassthroughResponse | null>(null);

  // Proxy, path and template state
  const [proxies, setProxies] = useState<Proxy[]>([]);
  const [proxyName, setProxyName] = useState("");
  const [path, setPath] = useState("");
  const [templateId, setTemplateId] = useState(defaultTemplateId ?? 1);

  // Derived from the state, during render.
  const proxy = proxies.find((p) => p.name === proxyName) ?? null;
  const paths = proxy ? requestPaths(proxy) : [];
  const target = requestTarget(proxy);

  const [requestJson, setRequestJson] = useState("");
  const method = requestJson.trim() ? "POST" : "GET";
  const [activeTab, setActiveTab] = useState<PromptTab>("request");

  // the server logs of the request that was sent last. The stream stays connected while another
  // tab is selected, so that its logs keep arriving.
  const [logRequestId, setLogRequestId] = useState<string | null>(null);
  const logStream = useLogStream(logStreamUrlForRequest(logStreamUrl || null, logRequestId));

  /** Select a Proxy, its first path, and the template's request for that path. */
  const selectProxy = (selected: Proxy | null) => {
    const firstPath = selected ? (requestPaths(selected)[0] ?? "") : "";
    setProxyName(selected?.name ?? "");
    setPath(firstPath);
    setRequestJson(getPromptTemplate(templateId, familyOfPath(firstPath), requestTarget(selected)));
  };

  // when the Proxies arrive: select the default one. An effect event, so that it reads the current
  // templateId without the Proxies being fetched again whenever the template changes.
  const onProxiesLoaded = useEffectEvent((loaded: Proxy[]) => {
    setProxies(loaded);
    const selected = defaultProxy(loaded);
    if (!selected) {
      console.warn(loggerPrefix, "No Proxies found from API");
    }
    selectProxy(selected);
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchProxies(sessionContext, proxiesApiUrl, controller.signal)
      .then((loaded) => onProxiesLoaded(loaded))
      .catch((err: Error) => {
        if (err.name !== "AbortError") {
          console.error(loggerPrefix, "Error fetching the Proxies:", err);
        }
      });
    return () => controller.abort();
  }, [sessionContext, proxiesApiUrl]);

  const handleEditorDidMount = (editorInstance: monaco.editor.IStandaloneCodeEditor) => {
    setEditor(editorInstance);
  };
  const handleProxyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = proxies.find((p) => p.name === e.target.value) ?? null;
    selectProxy(selected);
  };
  const handlePathChange = (newPath: string) => {
    const family = familyOfPath(newPath);
    // a path of another api gets that api's request; the user's edits are kept within one api.
    if (family !== familyOfPath(path)) {
      setRequestJson(getPromptTemplate(templateId, family, target));
    }
    setPath(newPath);
  };
  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newTemplateId = parseInt(e.target.value, 10);
    setTemplateId(newTemplateId);
    setRequestJson(getPromptTemplate(newTemplateId, familyOfPath(path), target));
  };

  const handleSend = async () => {
    if (isSending || !proxy) {
      return;
    }

    setIsSending(true);
    // the response tab shows that the request is on its way.
    setActiveTab("response");
    const started = performance.now();
    // the request's own id, which tags its server logs.
    const requestId = newRequestId();
    setLogRequestId(requestId);
    const requestContext = { ...sessionContext, smarterRequestId: requestId };
    try {
      // ApiUrl is absolute when Django renders the page, and relative in the Vite dev server's index.html.
      const apiUrl = new URL(sessionContext.ApiUrl, window.location.href);
      const relativePath = `${encodeURIComponent(proxy.name)}/${path.trim().replace(/^\/+/, "")}`;
      const url = new URL(relativePath, apiUrl).toString();
      let res: Response;
      if (method === "GET") {
        res = await getDjangoUrl(requestContext, url);
      } else {
        res = await fetchDjangoUrl(requestContext, url, requestJson);
      }
      const text = await res.text();
      // a body that isn't JSON, such as a proxy's HTML error page, is shown as it is.
      let body: unknown = text;
      try {
        body = JSON.parse(text);
      } catch {
        console.warn(loggerPrefix, `the response from ${url} isn't JSON`);
      }
      console.debug(loggerPrefix, `fetched response from ${url}`);
      setApiResponse({
        status: res.status,
        statusText: res.statusText,
        body,
        elapsedMs: performance.now() - started,
        size: new Blob([text]).size,
      });
    } catch (err) {
      console.error(loggerPrefix, "Error sending the request:", err);
      const message = err instanceof Error ? err.message : String(err);
      setApiResponse({
        status: 0,
        statusText: "",
        body: { error: { message } },
        elapsedMs: performance.now() - started,
        size: 0,
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <div className="row d-flex mb-3">
        <div className="col-lg-12">
          <h3 className="mt-4 p-4">{gettext("LLM Provider API Passthrough")}</h3>
          <ul className="nav nav-tabs" role="tablist">
            <li className="nav-item" role="presentation">
              <button
                className={`nav-link ${activeTab === "request" ? "active" : ""}`}
                type="button"
                onClick={() => setActiveTab("request")}
                role="tab"
                aria-selected={activeTab === "request"}
              >
                {gettext("Request")}
              </button>
            </li>
            <li className="nav-item" role="presentation">
              <button
                className={`nav-link ${activeTab === "response" ? "active" : ""}`}
                type="button"
                onClick={() => setActiveTab("response")}
                role="tab"
                aria-selected={activeTab === "response"}
              >
                {gettext("Response")}
              </button>
            </li>
            {logStreamUrl && (
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === "logs" ? "active" : ""}`}
                  type="button"
                  onClick={() => setActiveTab("logs")}
                  role="tab"
                  aria-selected={activeTab === "logs"}
                >
                  {gettext("Server Logs")}
                </button>
              </li>
            )}
          </ul>

          {activeTab === "request" && (
            <LLMProviderPassthroughRequest
              proxies={proxies}
              proxyName={proxyName}
              proxy={proxy}
              path={path}
              paths={paths}
              method={method}
              templateId={templateId}
              isSending={isSending}
              editor={editor}
              requestJson={requestJson}
              onProxyChange={handleProxyChange}
              onPathChange={handlePathChange}
              onTemplateChange={handleTemplateChange}
              onSend={handleSend}
              onEditorDidMount={handleEditorDidMount}
              onRequestJsonChange={setRequestJson}
            />
          )}

          {activeTab === "response" && (
            <LLMProviderPassthroughResponse apiResponse={apiResponse} isProcessing={isSending} />
          )}

          {activeTab === "logs" && logStreamUrl && (
            <div className="passthrough-server-logs rounded p-3">
              <ServerLogs
                {...logStream}
                idleText={logRequestId ? null : gettext("Send a request to see its server logs here.")}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Prompt;
