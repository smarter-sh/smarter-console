/**
 * The A/B test report, as a component: the LLMClient list's A/B test tab renders ExperimentReport. main.tsx is the
 * package's development page only.
 *
 * The package's source uses relative imports, so that the console's build can import it.
 */
export { ExperimentReport, default } from "./components/ExperimentReport";
export type { ExperimentReportProps } from "./components/ExperimentReport";
