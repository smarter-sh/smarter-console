#!/usr/bin/env bash
# Copy the Smarter backend's api contracts that the console reads, then regenerate their TypeScript types.
#
# The backend (smarter-sh/smarter) owns these JSON Schemas: it generates them from its Pydantic models, and its
# tests fail when a committed schema is out of date. Each package that reads one keeps a copy in its contract/
# folder, from which `npm run contract:types` generates its TypeScript types:
#
# - the console's session (GET /api/web/session/)              -> packages/smarter-console
# - Smarter Chat's api                                          -> packages/smarter.sh-chat
# - the Extensions console's api                                -> packages/smarter-extension-console
# - the LLM tool list's Extensions tab                          -> packages/smarter-llmtool-list
# - a deployed LLMClient's page                                 -> packages/smarter-llmclient-deployment
# - the workbench's Architecture tab                            -> packages/smarter-llmclient-architecture
# - the API key manager (a Proxy's API Keys tab, an API key's
#   Usage & Budgets tab)                                        -> packages/smarter-common
# - the Reports and History tabs of LLMClients, API keys,
#   Custom Domains, LLM tools, Extensions, MCPClients,
#   Vectorsearches and Vectorstores                             -> packages/smarter-common
# - the diagrams of a resource: what happens to a prompt, which
#   budget stops it first, and what a change reaches            -> packages/smarter-common
# - a Proxy's Reports and History tabs                          -> packages/smarter-proxy-list
# - a Provider's Reports tab, and the Reports page's Model
#   costs reports                                               -> packages/smarter-provider-list
# - the CLI Activity page's Reports and History tabs            -> packages/smarter-cli-reports
# - the Reports page's Accounts, Users, Class progress, Budgets
#   and Credentials reports                                     -> packages/smarter-account-reports
# - the Reports page's Guardrails reports, and a guardrail's
#   Reports tab                                                 -> packages/smarter-guardrail-reports
# - an Interview's Reports tab                                  -> packages/smarter-interview-reports
# - an LLMClient's A/B test tab                                 -> packages/smarter-experiment-reports
# - the Reports page's LLMHosts report                          -> packages/smarter-llmhost-list
# - the Approvals page, of tool calls that wait for an approver -> packages/smarter-tool-call-approvals
# - App Builder's projects                                      -> packages/smarter-app-builder
# - a Database's login and SQL scripts                         -> packages/smarter-storage-list
#
# Run it after the backend's contracts change (make contracts), then run the tests.
#
# usage, from the repository root:
#   scripts/sync-contracts.sh [path of a smarter checkout, default ../smarter] [git ref]
#
# With a git ref (e.g. origin/main, or a release tag), the files are read at that ref with git show, without
# changing the checkout. Without one, they are copied from the checkout's working tree.
set -euo pipefail

SMARTER="${1:-../smarter}"
REF="${2:-}"

# "<path in the smarter repository> <package folder> <file name in its contract/ folder>"
CONTRACTS=(
  "smarter/smarter/apps/backoffice/console/session/console-session.schema.json smarter-console console-session.schema.json"
  "smarter/smarter/apps/backoffice/prompt/contract/chat-contract.schema.json smarter.sh-chat chat-contract.schema.json"
  "smarter/smarter/apps/backoffice/llmtool/extension/extension-console.schema.json smarter-extension-console extension-console.schema.json"
  "smarter/smarter/apps/backoffice/llmtool/views/listview/extension-list.schema.json smarter-llmtool-list extension-list.schema.json"
  "smarter/smarter/apps/frontoffice/llmclient/views/llmclient-deployment.schema.json smarter-llmclient-deployment llmclient-deployment.schema.json"
  "smarter/smarter/apps/backoffice/prompt/views/detailviews/llmclient-architecture.schema.json smarter-llmclient-architecture llmclient-architecture.schema.json"
  "smarter/smarter/apps/core/drf/api/web/api-keys.schema.json smarter-common api-keys.schema.json"
  "smarter/smarter/lib/reports/engine/resource-usage.schema.json smarter-common resource-usage.schema.json"
  "smarter/smarter/apps/backoffice/console/diagrams/resource-diagrams.schema.json smarter-common resource-diagrams.schema.json"
  "smarter/smarter/apps/backoffice/proxy/api/web/reports/proxy-usage.schema.json smarter-proxy-list proxy-usage.schema.json"
  "smarter/smarter/apps/backoffice/provider/api/web/reports/provider-usage.schema.json smarter-provider-list provider-usage.schema.json"
  "smarter/smarter/apps/backoffice/api/web/cli/reports/cli-usage.schema.json smarter-cli-reports cli-usage.schema.json"
  "smarter/smarter/apps/core/account/api/web/reports/account-reports.schema.json smarter-account-reports account-reports.schema.json"
  "smarter/smarter/apps/backoffice/guardrail/api/web/reports/guardrail-reports.schema.json smarter-guardrail-reports guardrail-reports.schema.json"
  "smarter/smarter/apps/frontoffice/interview/api/web/reports/interview-reports.schema.json smarter-interview-reports interview-reports.schema.json"
  "smarter/smarter/apps/frontoffice/llmclient/api/web/experiments/experiment-report.schema.json smarter-experiment-reports experiment-report.schema.json"
  "smarter/smarter/apps/backoffice/llmhost/api/web/reports/llmhost-reports.schema.json smarter-llmhost-list llmhost-reports.schema.json"
  "smarter/smarter/apps/backoffice/llmtool/approvals/tool-call-approvals.schema.json smarter-tool-call-approvals tool-call-approvals.schema.json"
  "smarter/smarter/apps/frontoffice/appbuilder/api/web/app-builder.schema.json smarter-app-builder app-builder.schema.json"
  "smarter/smarter/apps/backoffice/storage/app-storage.schema.json smarter-storage-list app-storage.schema.json"
)

if [ ! -d "$SMARTER/smarter/smarter/apps" ]; then
  echo "No smarter checkout at $SMARTER" >&2
  exit 1
fi

copied=()
for contract in "${CONTRACTS[@]}"; do
  read -r source package name <<< "$contract"
  target="packages/$package/contract/$name"
  if [ -n "$REF" ]; then
    # git cat-file -e "<ref>:<path>" succeeds, printing nothing, when the file exists at that ref. A contract that
    # is newer than the ref, e.g. one added on alpha after the release that the weekly API Contract Sync reads,
    # keeps the copy that the package already has, which came from a newer checkout.
    if ! git -C "$SMARTER" cat-file -e "$REF:$source" 2> /dev/null; then
      echo "$source isn't in $REF: keeping $target"
      continue
    fi
    git -C "$SMARTER" show "$REF:$source" > "$target"
  else
    cp "$SMARTER/$source" "$target"
  fi
  copied+=("$target")
  echo "$source -> $target"
done

# The copies are formatted as the repository's other files are, except those that .prettierignore keeps
# byte for byte as the backend writes them.
npx --no-install prettier --write --log-level warn "${copied[@]}"

# once per package: a package with several contracts, e.g. smarter-common, generates all of their types at once.
packages=()
for contract in "${CONTRACTS[@]}"; do
  read -r _ package _ <<< "$contract"
  if [[ ! " ${packages[*]:-} " =~ " $package " ]]; then
    packages+=("$package")
  fi
done
for package in "${packages[@]}"; do
  (cd "packages/$package" && npm run --silent contract:types)
done
