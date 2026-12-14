/**
 * The MSW server that answers the API requests made in tests.
 *
 * Every request must be answered by a handler: an unhandled request fails the test. Add a
 * test's handlers with server.use(); they are removed after each test.
 *
 * The one handler that every test has is of the diagram of what a change reaches, which stands above
 * the list of a resource's dependents in each list's detail dialog. It answers that there is none, so
 * that the tests of the lists need not know of it. The diagram's own tests override it: see ./diagrams.
 */
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const server = setupServer(
  http.get("/api/web/dashboard/diagrams/:recordLocator/change-reach/", () =>
    HttpResponse.json({ error: "Not found." }, { status: 404 }),
  ),
);
