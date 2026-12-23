# Smarter Interviews List

The Interviews list of the Smarter web console, at [/interview/](http://localhost:9357/interview/). The
single-page console, `@smarter/console`, renders this package's `InterviewList` at that path (see
`smarter-console/src/lib/lists.ts`), with a session context whose api url is the list's. The
package has no build of its own.

- Django page: [smarter.apps.frontoffice.interview.views.listview.view.InterviewListView](../../../smarter/apps/frontoffice/interview/views/listview/view.py), a `ConsoleAppView` subclass that keeps the
  page's url name, which the dashboard's global search links to.
- List api: [smarter.apps.frontoffice.interview.views.listview.api](../../../smarter/apps/frontoffice/interview/views/listview/api.py).

## Development

```console
cd smarter/react
npm run dev -w @smarter/interview-list         # http://localhost:5173/, against the Django dev server at :9357
npm run storybook -w @smarter/interview-list
npm run test -w @smarter/interview-list
```
