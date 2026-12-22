/**
 * Example data for this package's stories and tests: what the Django api returns.
 * See smarter.apps.backoffice.proxy.api.web.passthrough.
 */
import type { SessionContext } from "@smarter/common";

import type { Proxy } from "../components/Proxies";

/** The session's passthrough api, to which the page appends the Proxy's name and path. */
export const API_URL = "/api/web/proxy/passthrough/";
/** The Proxy app's list api. See smarter.apps.backoffice.proxy.views.listview.api. */
export const PROXIES_API_URL = "/api/web/proxy/listview/";

export const sessionContext: SessionContext = {
  ApiUrl: API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/prompt-passthrough",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

export function makeProxy(name: string, overrides: Partial<Proxy> = {}): Proxy {
  return {
    name,
    description: `The ${name} API, through Smarter.`,
    providerName: name,
    providerDefaultModel: `${name}-model`,
    upstreamUrl: `https://api.${name}.example.com/v1/`,
    allowedPaths: ["chat/completions", "models", "models/*"],
    isActive: true,
    ...overrides,
  };
}

export const proxies: Proxy[] = [
  makeProxy("anthropic", {
    providerDefaultModel: "claude-haiku-4-5",
    upstreamUrl: "https://api.anthropic.com/",
    allowedPaths: ["v1/messages", "v1/messages/count_tokens", "v1/models", "v1/models/*"],
  }),
  makeProxy("googleai", {
    providerDefaultModel: "gemini-2.5-flash",
    upstreamUrl: "https://generativelanguage.googleapis.com/",
    allowedPaths: ["v1beta/models", "v1beta/models/*"],
  }),
  makeProxy("openai", { providerDefaultModel: "gpt-4o-mini", upstreamUrl: "https://api.openai.com/v1/" }),
  makeProxy("retired", { isActive: false }),
];

export const completion = {
  id: "chatcmpl-123",
  object: "chat.completion",
  model: "gpt-4o-mini-2024-07-18",
  choices: [{ index: 0, message: { role: "assistant", content: "Hello! How can I help?" }, finish_reason: "stop" }],
  usage: { prompt_tokens: 13, completion_tokens: 7, total_tokens: 20 },
};

/** The model answers with a tool call instead of text. */
export const toolCallCompletion = {
  ...completion,
  choices: [
    {
      index: 0,
      message: {
        role: "assistant",
        content: null,
        tool_calls: [
          {
            id: "call_1",
            type: "function",
            function: { name: "get_current_weather", arguments: '{"location":"San Francisco, CA"}' },
          },
        ],
      },
      finish_reason: "tool_calls",
    },
  ],
};

/** An error in Smarter's journaled shape, with its stack trace. */
export const providerError = {
  error: {
    errorClass: "NotFoundError",
    stacktrace:
      'Traceback (most recent call last):\n  File "smarter/apps/backoffice/provider/clients.py", line 197, in handler\n    response = self.create_chat_completion(data, logger_prefix)\nopenai.NotFoundError: Error code: 404\n',
    description: "Error code: 404 - The model `no-such-model` does not exist or you do not have access to it.",
    status: 400,
    cause: "Python Exception",
    thing: "Prompt",
    command: "prompt",
  },
  api: "smarter.sh/v1",
  metadata: { command: "prompt", thing: "Prompt" },
};

/** A Proxy's own error: the path isn't one that it forwards. See smarter.apps.backoffice.proxy.exceptions. */
export const proxyError = {
  error: { message: "The path files is not allowed.", type: "smarter_proxy_error", code: "path_not_allowed" },
};

/** The server log stream. See smarter.apps.backoffice.dashboard.views.terminal_emulator.api.streams. */
export const LOG_STREAM_URL = "http://localhost:9357/api/web/dashboard/logs/stream/";

/** The recent server logs of a prompt, which the log stream sends first, in its "bulk" event. */
export const bulkLogs = [
  {
    message:
      "2026-01-01 12:00:00,000 INFO \u001b[1;34msmarter.apps.backoffice.prompt\u001b[0m passthrough request received",
    level: "INFO",
    logger: "smarter.apps.backoffice.prompt",
    timestamp: 1767268800,
    request_id: "0123456789abcdef0123456789abcdef",
  },
  {
    message: "2026-01-01 12:00:01,000 DEBUG smarter.apps.backoffice.prompt sending the request to openai",
    level: "DEBUG",
    logger: "smarter.apps.backoffice.prompt",
    timestamp: 1767268801,
    request_id: "0123456789abcdef0123456789abcdef",
  },
];
