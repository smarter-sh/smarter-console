/**
 * The web console's Approvals page, as a component: the console renders ToolCallApprovals at /llm-tools/approvals.
 * main.tsx is the package's development page only.
 *
 * The package's source uses relative imports, so that the console's build can import it.
 */
export { ToolCallApprovals, default } from "./App";
export type { ToolCallApprovalsProps } from "./App";
