/**
 * The API key manager's example data and MSW handlers, for the tests and stories of a list package that shows
 * @smarter/common's ApiKeyManager in a detail tab, e.g. a Proxy's API Keys, or an API key's Usage & Budgets.
 *
 *     import { apiKeyHandlers } from "@test/apiKeys";
 *     server.use(...listHandlers(), resourceDetailHandler(), ...apiKeyHandlers());
 */
export * from "../packages/smarter-common/src/mocks/apiKeys";
