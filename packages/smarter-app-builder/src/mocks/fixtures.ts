/**
 * Example data for this package's stories and tests: what the Django api returns. See
 * smarter.apps.frontoffice.appbuilder.api.web.contract; src/contract.test.ts checks that they match it.
 */
import type { SessionContext } from "@smarter/common";

import type {
  AppApplyResult,
  AppFolder,
  AppGitResult,
  AppProjectDetail,
  AppProjectItem,
  AppProjectRow,
} from "../contract.gen";
import { PROJECTS_API_URL } from "../lib/api";

export const sessionContext: SessionContext = {
  ApiUrl: PROJECTS_API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/app-builder",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

export const CHAT_API_URL = "/api/v1/llm-clients/rMTAwMDAwNDgx/";
export const WELCOME = "What would you like to build?";

/** An app that App Builder has named. */
export const project: AppProjectItem = {
  id: "rMTAwx",
  name: "Vaccine Assistant",
  description: "Answers pet owners' vaccine questions after hours.",
  createdAt: "2026-12-24T18:04:00Z",
  updatedAt: "2026-12-24T18:30:00Z",
  workedOnAt: "2026-12-24T18:31:00Z",
};

/** An app that was just created. */
export const newProject: AppProjectItem = {
  id: "rMTAyx",
  name: "Untitled app",
  description: "",
  createdAt: "2026-12-24T19:00:00Z",
  updatedAt: "2026-12-24T19:00:00Z",
  workedOnAt: "2026-12-24T19:00:00Z",
};

/** The two apps, as rows of the list. */
export const projectRow: AppProjectRow = { ...project, manifests: 3, appliedManifests: 1, status: "modified" };
export const newProjectRow: AppProjectRow = { ...newProject, manifests: 0, appliedManifests: 0, status: "designing" };

/** No folder is connected. */
export const noFolder: AppFolder = {
  isConnected: false,
  name: "",
  computer: "",
  connectCommand: "smarter app connect vaccine-assistant --project rMTAwx",
  configureCommand:
    "smarter configure --root_domain platform.example.com --account_number 1234-5678-9012 --api_key YOUR_API_KEY",
  checkCommand: "smarter whoami",
  branch: "",
  hasRemote: false,
  hasCommits: false,
  ahead: 0,
  behind: 0,
  changes: [],
  conflicts: [],
};

/** A folder on the person's computer, with work that isn't on GitHub yet. */
export const connectedFolder: AppFolder = {
  ...noFolder,
  isConnected: true,
  name: "vaccine-assistant",
  computer: "front-desk",
  branch: "main",
  hasRemote: true,
  hasCommits: true,
  ahead: 2,
  behind: 1,
  changes: [
    { path: "docs/Design.md", code: "M" },
    { path: "src/frontoffice/llm-clients/assistant.yaml", code: "??" },
  ],
  conflicts: ["README.md"],
};

/** What the api answers when git ran. */
export const gitResult: AppGitResult = { succeeded: true, message: "", output: "[main 1f2e3d4] Add the assistant" };

/** The app's page, after a few answers. */
export const detail: AppProjectDetail = {
  project,
  chat: {
    apiUrl: CHAT_API_URL,
    sessionKey: "e019a5c1cb2c1cb87992d2d03bccaf44c9d98406b46de5516a4fa03650038ac8",
    llm: {
      provider: "openai",
      providerOwner: "admin",
      model: "gpt-test",
      manifestUrl: "",
      contactName: "Ada Moreno",
      contactEmail: "support@example.com",
      contactUrl: "https://example.com/contact",
    },
  },
  designPath: "docs/Design.md",
  design:
    "# Vaccine Assistant\n\n## What it is for\n\nIt answers **routine** questions after hours.\n\n" +
    "## Open questions\n\n- What counts as an emergency?\n",
  records: [
    { key: "3f2a91bc", kind: "requirement", text: "It never suggests a dose.", reason: "The clinic's licence." },
    { key: "77ab01cd", kind: "decision", text: "English and Chinese.", reason: "" },
    { key: "90fe12ab", kind: "note", text: "Ask who answers on Sundays.", reason: "" },
  ],
  files: [
    { path: "CLAUDE.md", state: null },
    { path: "docs/Design.md", state: null },
    { path: "skills/smarter-app-design/SKILL.md", state: null },
    { path: "src/backoffice/secrets/clinic.yaml", state: "applied" },
    { path: "src/frontoffice/guardrails/dosage.yaml", state: "modified" },
    { path: "src/frontoffice/llm-clients/assistant.yaml", state: "new" },
    { path: "src/frontoffice/llm-clients/old.yaml", state: "deleted" },
  ],
  manifests: [
    {
      path: "src/frontoffice/guardrails/dosage.yaml",
      kind: "Guardrail",
      name: "clinic_dosage",
      content: "kind: Guardrail\n",
      state: "modified",
      error: "The pattern is not valid.",
    },
  ],
  secrets: [
    { name: "clinic_db_password", description: "The password of the clinic's database.", isSaved: false },
    { name: "clinic_api_key", description: "The key of the booking system.", isSaved: true },
  ],
  explainsGit: false,
  folder: noFolder,
};

/** The page of an app that was just created. */
export const newDetail: AppProjectDetail = {
  ...detail,
  project: newProject,
  design: "",
  records: [],
  files: [],
  manifests: [],
  secrets: [],
};

/** What the api answers when all of these manifests are applied. */
export function applyResult(paths: string[], page: AppProjectDetail = detail): AppApplyResult {
  const applied = page.manifests.filter(({ path }) => paths.includes(path));
  const results = applied.map(({ path, kind, name }) => ({
    path,
    kind,
    name,
    status: "applied" as const,
    message: "",
    url: kind === "LLMClient" ? "/workbench/llm-clients/rMTAwMDAwNDgx/prompt/" : "",
  }));
  return { results };
}

/** The text of the app's files, by path. */
export const fileContents: Record<string, string> = {
  "docs/Design.md": detail.design,
  "CLAUDE.md": "# Vaccine Assistant\n\nRead the **design** first.\n",
  "src/frontoffice/guardrails/dosage.yaml": "kind: Guardrail\nmetadata:\n  name: clinic_dosage\n",
  "src/frontoffice/llm-clients/assistant.yaml": "kind: LLMClient\nmetadata:\n  name: clinic_assistant\n",
};

/** The chat's configuration, with the fields that Smarter Chat needs. */
export const chatConfig = {
  contract: 2,
  session_key: detail.chat.sessionKey,
  sandbox_mode: false,
  debug_mode: false,
  llmclient: {
    id: 1,
    name: "smarter_app_builder",
    app_name: "App Builder",
    app_assistant: "App Builder",
    app_welcome_message: WELCOME,
    app_example_prompts: [],
    app_placeholder: "Describe your app",
    url_llmclient: `http://localhost${CHAT_API_URL}`,
    provider: "openai",
    default_model: "gpt-test",
    version: "1.0.0",
  },
  meta_data: {},
  history: { chat_history: [] },
};
