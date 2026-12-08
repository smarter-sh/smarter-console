/**
 * UsageAndBudgets React Component
 *
 * The Usage & Budgets tab of an API key's detail (see TabbedListView and ResourceDetail in @smarter/common): the
 * key's usage over the last 30 days, and the budgets attached to it, which cap what the key may spend, whatever it
 * calls. A user who may manage the key attaches and detaches budgets, and revokes or activates it. See
 * ApiKeyManager in @smarter/common.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - object (AuthToken): The API key.
 *
 * Usage:
 * <UsageAndBudgets sessionContext={sessionContext} object={authtoken} onRequery={onRequery} />
 */
import { ApiKeyManager, gettext } from "@smarter/common";

import type { AuthTokenDetailViewProps } from "../../lib/Types";

function UsageAndBudgets({ sessionContext, object: authtoken }: AuthTokenDetailViewProps) {
  return (
    <ApiKeyManager
      sessionContext={sessionContext}
      filter={{ keyId: authtoken.id }}
      allowCreate={false}
      emptyText={gettext("This API key's usage is not available to you.")}
    />
  );
}

export default UsageAndBudgets;
