/**
 * The LLM Host list, and the LLMHosts report, as components, for the single-page console (@smarter/console), which
 * renders the list at its page's path, and the report on its Reports page. main.tsx is the package's development page
 * only.
 *
 * The package's source uses relative imports, so that another package's build can import it.
 */
export { default as LLMHostList } from "./App";
export { LLMHostReports, type LLMHostReportsProps } from "./LLMHostReports";
