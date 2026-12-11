/**
 * The resource usage reports' example data and MSW handlers, for the tests and stories of a list package that shows
 * @smarter/common/reports' Reports and History tabs, or its usage summary: LLMClients, API keys, Custom Domains, LLM
 * tools, Extensions and MCPClients.
 *
 *     import { resourceReportHandlers } from "@test/resourceReports";
 *     server.use(...listHandlers(), resourceDetailHandler(), ...resourceReportHandlers("llmclient"));
 */
export * from "../packages/smarter-common/src/mocks/resourceReports";

import { server } from "./server";

/** Records the paths, with their query strings, of the requests that the test sends from now on. */
export function recordRequestPaths(): string[] {
  const paths: string[] = [];
  server.events.on("request:start", ({ request }) => {
    const url = new URL(request.url);
    paths.push(url.pathname + url.search);
  });
  return paths;
}
