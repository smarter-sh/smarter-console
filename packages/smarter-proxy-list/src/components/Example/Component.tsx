/**
 * Example React Component
 *
 * The Example tab of a Proxy's detail: a curl command that calls the provider's api through the Proxy, with a Smarter
 * API key in the SMARTER_API_KEY environment variable. The user chooses which of the Proxy's paths it calls, and
 * copies it.
 *
 * Props:
 * - sessionContext (SessionContext): Unused; the detail tabs' props.
 * - object (Proxy): The Proxy.
 *
 * Usage:
 * <Example sessionContext={sessionContext} object={proxy} onRequery={onRequery} />
 */
import { useId, useState } from "react";
import { CodeBlock, gettext, interpolate, interpolateNodes, plainLines, useCopyToClipboard } from "@smarter/common";

import type { ProxyDetailViewProps } from "../../lib/Types";

import { API_KEY_VARIABLE, curlCommand, examplePaths } from "./curl";

export default function Example({ object: proxy }: ProxyDetailViewProps) {
  const pathId = useId();
  const paths = examplePaths(proxy);
  const [chosenPath, setChosenPath] = useState<string | null>(null);
  const { copy, copied } = useCopyToClipboard();

  if (!proxy.url) {
    return <p className="text-muted">{gettext("The proxy endpoints are disabled. Set SMARTER_ENABLE_PROXY=true.")}</p>;
  }
  if (!paths.length) {
    return (
      <p className="text-muted">{gettext("This Proxy allows only path patterns, such as models/*: no example.")}</p>
    );
  }

  const path = chosenPath ?? paths[0];
  const command = curlCommand(proxy, path);
  return (
    <div className="proxy-example">
      <p>
        {interpolateNodes(
          gettext(
            "Call the provider's API through the Proxy, with a Smarter API key in %(variable)s. Issue one on the API Keys tab.",
          ),
          { variable: <code>{API_KEY_VARIABLE}</code> },
        )}
      </p>
      <div className="d-flex gap-2 align-items-center mb-3">
        <label htmlFor={pathId} className="form-label mb-0">
          {gettext("Path")}
        </label>
        <select
          id={pathId}
          className="form-select form-select-sm w-auto"
          value={path}
          onChange={(event) => setChosenPath(event.target.value)}
        >
          {paths.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-sm btn-light border" onClick={() => void copy(command)}>
          <i className={copied ? "bi bi-clipboard-check md-green" : "bi bi-clipboard"} />{" "}
          {copied ? gettext("Copied") : gettext("Copy")}
        </button>
      </div>
      <CodeBlock lines={plainLines(command)} label={gettext("curl command")} />
      {proxy.providerDefaultModel && (
        <p className="form-text">
          {interpolate(gettext("The model is the Provider's default, %(model)s: change it to any that it offers."), {
            model: proxy.providerDefaultModel,
          })}
        </p>
      )}
    </div>
  );
}
