/**
 * ApiKeys React Component
 *
 * The API Keys tab of a Proxy's detail (see TabbedListView and ResourceDetail in @smarter/common): the Smarter API
 * keys that may call only this Proxy, with their usage and budgets, and a button that issues one. A new key's
 * token is shown once, with an example that calls the provider through the Proxy with it. See ApiKeyManager in
 * @smarter/common.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - object (Proxy): The Proxy.
 *
 * Usage:
 * <ApiKeys sessionContext={sessionContext} object={proxy} onRequery={onRequery} />
 */
import { ApiKeyManager, gettext } from "@smarter/common";

import type { ProxyDetailViewProps } from "../../lib/Types";
import { quickStart } from "../../lib/format";

function ApiKeys({ sessionContext, object: proxy }: ProxyDetailViewProps) {
  return (
    <ApiKeyManager
      sessionContext={sessionContext}
      filter={{ scope: proxy.recordLocator }}
      quickStart={(token) => quickStart(proxy, token)}
      emptyText={gettext("This Proxy has no API keys. A key issued here may call this Proxy, and nothing else.")}
    />
  );
}

export default ApiKeys;
