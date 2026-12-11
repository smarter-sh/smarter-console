/**
 * The web console's CLI Activity page, as a component: the console renders CliReports at /dashboard/cli-activity.
 * main.tsx is the package's development page only.
 *
 * The package's source uses relative imports, so that the console's build can import it.
 */
export { CliReports, default } from "./App";
export type { CliReportsProps } from "./App";
/** The cli's usage reports alone, without the page's heading and History, e.g. for the console's Reports page. */
export { Reports as CliUsageReports } from "./components/Reports";
export type { ReportsProps as CliUsageReportsProps } from "./components/Reports";
