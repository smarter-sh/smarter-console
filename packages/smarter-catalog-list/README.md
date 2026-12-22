# Smarter Catalogs List

The Catalogs list of the Smarter web console, at `/catalog/`. The single-page console, `@smarter/console`, renders
this package's `CatalogList` at that path (see `packages/smarter-console/src/lib/lists.ts`), with a session context
whose api url is the list's. The package has no build of its own.

A Catalog is what a business sells: its items, the choices that each item offers, and their prices. The list shows
each Catalog's currency and number of items, and its detail shows the items, with their prices, and the modifier
groups.

On the backend, in the smarter repository:

- Django page: `smarter.apps.frontoffice.catalog.views.listview.view.CatalogListView`, a `ConsoleAppView` subclass that keeps the
  page's url name, which the dashboard's global search links to.
- List api: `smarter.apps.frontoffice.catalog.views.listview.api`, at `/api/web/catalog/listview/`.

## Development

```console
npm run dev -w @smarter/catalog-list         # http://localhost:5173/, against the Django dev server at :9357
npm run storybook -w @smarter/catalog-list
npm run test -w @smarter/catalog-list
```
