/**
 * The Guardrails reports, as components: the console's Reports page renders GuardrailReports for its Guardrails
 * subject, and the guardrail list's Reports tab renders GuardrailDetail. main.tsx is the package's development page
 * only.
 *
 * The package's source uses relative imports, so that the console's build can import it.
 */
export { GuardrailReports, default } from "./GuardrailReports";
export type { GuardrailReportsProps } from "./GuardrailReports";
export { GuardrailDetail } from "./components/GuardrailDetail";
export type { GuardrailDetailProps } from "./components/GuardrailDetail";
