# Smarter Common React Components

This is the Smarter Common source code for React apps that are
part of the web console. It is a local package dependency of several
of the React apps used in the Smarter web console.

Contains the following:

- React Tabbed ListView that works with any Smarter resource
  (Plugin, LLMClient, etcetera). Implements a session-cached
  toggle view of any List REST API response.
- Django REST API integration functions
- `@smarter/common/reports`, a subpath of its own: a resource's usage reports tab
  (`UsageReports`), with the charts, tables, formatting and printing that its reports
  are built from, which a Proxy's and a Provider's Reports tabs use. It draws its
  charts with recharts, so it is kept out of the package's index: only the pages that
  import it, which the console loads lazily, download recharts. Workspace tools resolve
  it to its source through `workspaceSources.ts`, which lists it before `@smarter/common`.
  It also holds the resource usage reports, which LLMClients, API keys, Custom Domains,
  LLM tools, Extensions and MCPClients share, as they share one backend contract
  (`contract/resource-usage.schema.json`): `resourceReportTabs()`, a list's Reports and
  History detail tabs, and `ResourceSummaryButton`, a list's toolbar button that opens
  the usage of every resource of its kind.

Downstream React apps install this package as
`npm install ../lib/smarter-common/dist`, leading to the
following dependency being created in package.json:

```json
  "dependencies": {
    "@smarter/common": "file:../lib/smarter-common/smarter-common-x.y.z.tgz",
    "react": "^19.2.5",
    "react-dom": "^19.2.5",
  },
```

## Production Build

The following creates a smarter-common-x.y.z.tgz distribution file in the root of
this repo. Be aware that .gitignore excludes *.tgz from git, thus, it is necessary
to have run this procedure at least once in development environments.

Optional 'clean slate' steps:

```console
unset NODE_ENV
npm config delete production
npm config delete omit
npm config get production
npm config get omit
rm -f package-lock.json
npm install
rm smarter-common*.tgz
```

To build and package for distribution

```console
rm -rf node_modules
npm ci --include=dev
npm run build
npm run pack:tgz
```

Be aware that this package has the following peer dependencies that require
occasional updates on major React releases:

```json
  "peerDependencies": {
    "react": "^19",
    "react-dom": "^19"
  },
```

## SessionContext

This is a common container that includes the information needed for integration
to Django. It is intended to be instantiated in the main.tsx of the React app
and then passed downstream as needed.

```typescript
import type { SessionContext } from "@smarter/common";

const sessionContext: SessionContext = {
  ApiUrl,
  csrfCookieName,
  djangoSessionCookieName,
  cookieDomain,
};

createRoot(rootEl).render(<App sessionContext={sessionContext} />);
```

## TabbedViewContext

This is a common container that provide the definitions for the object type,
and status and command bar React components to use for TabbedListView.

```typescript
import type { PluginTabbedViewContext, Plugin } from "@/lib/Types";
import ListView from "@/components/ListView";
import CardView from "@/components/CardView";

const pluginTabbedListViewContext: PluginTabbedViewContext = {
  objectType: {} as Plugin,
  objectTypeName: "plugin",
  ListView: ListView,
  CardView: CardView,
};
```

## TabbedListView

A common 2-tab list/card view that includes robust support features for managing
fetch operations to the back end and browser object caching.

```typescript
import { TabbedListView } from "@smarter/common";

function App({ sessionContext }: { sessionContext: SessionContext; }) {
  return (
    <>
      <TabbedListView sessionContext={sessionContext} tabbedListViewContext={pluginTabbedListViewContext}/>
    </>
  );
}
```
