import React from "react";
import Editor from "@monaco-editor/react";
import type { editor as monaco } from "monaco-editor";
import Toolbar from "../Toolbar";
import EditorViewToolbar from "../EditorViewToolbar";
import ProxySelector from "../ProxySelector";
import TemplateSelector from "../TemplateSelector";

import { type Proxy } from "../Proxies";

import "./styles.css";
import { gettext } from "@smarter/common";

/** The datalist of the paths that the selected Proxy offers. */
const PATHS_LIST_ID = "passthrough-request-paths";

export interface ProviderPassthroughRequestProps {
  proxies: Proxy[];
  proxyName: string;
  /** The selected Proxy, or null while the Proxies load. */
  proxy: Proxy | null;
  /** The path, after the Proxy's url, which the user may edit. */
  path: string;
  /** The paths that the Proxy offers, as suggestions. */
  paths: string[];
  /** GET without a body, POST with one. */
  method: "GET" | "POST";
  templateId: number;
  isSending: boolean;
  editor: monaco.IStandaloneCodeEditor | null;
  requestJson: string;
  onProxyChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onPathChange: (path: string) => void;
  onTemplateChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onSend: () => void;
  onEditorDidMount: (editorInstance: monaco.IStandaloneCodeEditor) => void;
  onRequestJsonChange: (value: string) => void;
}

export default function LLMProviderPassthroughRequest({
  proxies,
  proxyName,
  proxy,
  path,
  paths,
  method,
  templateId,
  isSending,
  editor,
  requestJson,
  onProxyChange,
  onPathChange,
  onTemplateChange,
  onSend,
  onEditorDidMount,
  onRequestJsonChange,
}: ProviderPassthroughRequestProps) {
  const endpoint = proxy ? `${proxy.upstreamUrl}${path}` : "";
  return (
    <div className="card shadow-sm">
      <div className="card-header d-block py-5">
        <div className="d-flex flex-wrap gap-4 mb-4">
          <label className="passthrough-request-field">
            <span className="passthrough-request-label">{gettext("Proxy")}</span>
            <ProxySelector proxies={proxies} value={proxyName} onChange={onProxyChange} />
          </label>
          <label className="passthrough-request-field">
            <span className="passthrough-request-label">{gettext("Path")}</span>
            <input
              type="text"
              aria-label={gettext("Path")}
              className="form-control form-control-sm font-monospace"
              style={{ width: "320px" }}
              list={PATHS_LIST_ID}
              value={path}
              onChange={(e) => onPathChange(e.target.value)}
            />
            <datalist id={PATHS_LIST_ID}>
              {paths.map((suggestion) => (
                <option key={suggestion} value={suggestion} />
              ))}
            </datalist>
          </label>
          <label className="passthrough-request-field">
            <span className="passthrough-request-label">{gettext("Prompt template")}</span>
            <TemplateSelector value={templateId} onChange={onTemplateChange} />
          </label>
        </div>
        {proxy?.description && <p className="text-gray-600 fs-7 mb-4">{proxy.description}</p>}
        <div className="input-group">
          <span className="input-group-text font-monospace fs-7">{method}</span>
          <input
            type="text"
            aria-label={gettext("Endpoint")}
            className="form-control bg-light font-monospace fs-7"
            value={endpoint}
            readOnly
          />
          <button className="btn btn-primary px-8" type="button" onClick={onSend} disabled={isSending || !proxy}>
            {isSending ? (
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
            ) : (
              <i className="ki-outline ki-send fs-4 me-1" aria-hidden="true"></i>
            )}
            {isSending ? gettext("SENDING...") : gettext("SEND")}
          </button>
        </div>
      </div>

      <div className="card-body">
        <Toolbar editor={editor} />
        <EditorViewToolbar editor={editor} />
        <Editor
          height="500px"
          defaultLanguage="json"
          theme="vs-dark"
          value={requestJson}
          onMount={onEditorDidMount}
          onChange={(value) => onRequestJsonChange(value || "")}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: '"Fira Code", "Consolas", "Monaco", monospace',
            fontLigatures: true,
            lineHeight: 22,
            formatOnPaste: true,
            formatOnType: true,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
