/**
 * Example data for this package's stories and tests: what the Smarter api returns, in version 2 of
 * the contract, and, for the tests of older platforms, in version 1. The configuration is a trimmed
 * copy of a real response of the config api, for the stackademy_sql LLMClient. See
 * smarter.apps.backoffice.prompt.views.detailviews.prompt_config_view.PromptConfigView.
 *
 * src/contract.test.ts validates these against contract/chat-contract.schema.json.
 */
import { withLegacyChatbot } from "@/lib/api";
import type { ApiMessage, ChatConfig, Contract, SmarterChatProps } from "@/types";

export const API_URL = "http://localhost:9357/workbench/llm-clients/rMTAwMDAwMQx/";
export const CONFIG_URL = `${API_URL}config/`;
export const PROMPT_URL = "http://localhost:9357/api/v1/llm-clients/rMTAwMDAwMQx/prompt/";
export const FEEDBACK_URL = `${API_URL}feedback/`;
export const ATTACHMENTS_URL = `${API_URL}attachments/`;
export const TRANSCRIPTION_URL = `${API_URL}transcription/`;
export const SESSION_KEY = "e019a5c1cb2c1cb87992d2d03bccaf44c9d98406b46de5516a4fa03650038ac8";

/** The props of the chat in sandbox mode, as the web console's workbench renders it. */
export const props: SmarterChatProps = {
  apiUrl: API_URL,
  toggleMetadata: true,
  csrfCookieName: "csrftoken",
  sessionCookieName: "session_key",
  cookieDomain: "localhost",
  smarterRequestId: "storybook-request-id",
};

export const examplePrompts = [
  "Do you offer any courses on AI?",
  "My budget is $1,000. What courses can I take?",
  "I want to study programming. What do you suggest?",
];

export function makeConfig(overrides: Partial<Contract.PromptChatApiConfig> = {}): ChatConfig {
  return withLegacyChatbot({
    contract: 2,
    session_key: SESSION_KEY,
    sandbox_mode: true,
    debug_mode: false,
    llmclient: {
      id: 1,
      url_llmclient: PROMPT_URL,
      user_profile: {
        user: { username: "admin", email: "admin@smarter.sh" },
        account: { accountNumber: "3141-5926-5359" },
      },
      default_system_role: "You are a helpful assistant. DO NOT GUESS.",
      name: "stackademy_sql",
      description: "Stackademy University course catalogue inquiries using the Stackademy SQL plugin.",
      version: "1.0.0",
      deployed: false,
      provider: "openai",
      default_model: "gpt-4o-mini",
      default_temperature: 1.0,
      default_max_tokens: 1024,
      app_name: "Stackademy",
      app_assistant: "Stanley",
      app_welcome_message: "Welcome to Stackademy! How can I help you today?",
      app_example_prompts: examplePrompts,
      app_placeholder: "Ask me anything about Stackademy courses...",
      app_info_url: "https://stackademy.edu/online-courses",
      app_file_attachment: false,
      total_tools: 2,
    },
    history: {
      chat_history: [],
      prompt_tool_call_history: [],
    },
    meta_data: {
      ready: true,
      is_deployed: false,
      is_chatbot_sandbox_url: true,
      url: CONFIG_URL,
    },
    plugins: {
      meta_data: { total_plugins: 1, plugins_returned: 1 },
      plugins: [
        {
          id: 1,
          created_at: "2026-01-01T12:00:00Z",
          updated_at: "2026-01-01T12:00:00Z",
          llmclient: 1,
          plugin_meta: {
            id: 16,
            created_at: "2026-01-01T12:00:00Z",
            updated_at: "2026-01-01T12:00:00Z",
            name: "stackademy_sql",
            description: "Query the Stackademy course catalogue.",
            version: "0.1.0",
            tags: ["db", "sql"],
            annotations: {},
            plugin_class: "sql",
          },
        },
      ],
    },
    ...overrides,
  });
}

export const config = makeConfig();

/**
 * A configuration without its diagnostic parts, as the platform returns it unless the client asks
 * for them with ?verbose=true: the session's tool calls, and the list of plugins.
 */
export function leanConfig(chatConfig: ChatConfig): ChatConfig {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { prompt_tool_call_history, ...history } = chatConfig.history;
  return makeConfig({
    ...chatConfig,
    history,
    plugins: {
      meta_data: { ...chatConfig.plugins.meta_data, plugins_returned: 0 },
      plugins: [],
    },
  });
}

/**
 * A configuration in version 1 of the contract, as older platforms return it: every key that contains
 * "llmclient" is renamed to contain "chatbot", at every depth.
 */
export function configV1(chatConfig: ChatConfig = config): Record<string, unknown> {
  const rename = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(rename);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key.replaceAll("llmclient", "chatbot"), rename(item)]),
    );
  };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { contract, ...rest } = chatConfig;
  return rename(rest) as Record<string, unknown>;
}

/** A chat session in progress, whose history the config api returns. */
export const chatHistory: ApiMessage[] = [
  { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
  { role: "assistant", content: "Welcome to Stackademy! How can I help you today?" },
  { role: "user", content: "Do you offer any courses on AI?" },
  {
    role: "assistant",
    content: null,
    tool_calls: [{ id: "call_1", type: "function", function: { name: "stackademy_sql", arguments: "{}" } }],
  },
  {
    role: "tool",
    tool_call_id: "call_1",
    content: '[{"course_code": "CS210", "course_name": "Artificial Intelligence"}]',
  },
  { role: "assistant", content: "Yes! CS210 Artificial Intelligence. See [the catalogue](https://stackademy.edu)." },
];

export const configWithHistory = makeConfig({
  history: {
    ...config.history,
    chat_history: chatHistory,
    prompt_tool_call_history: [
      {
        id: 1,
        created_at: "2026-01-01T12:00:01Z",
        updated_at: "2026-01-01T12:00:01Z",
        prompt: 7,
        plugin: 16,
        function_name: "stackademy_sql",
        function_args: "{}",
        request: { inquiry_type: "courses" },
        response: [{ course_code: "CS210", course_name: "Artificial Intelligence" }],
      },
    ],
  },
});

/** The ids of the LLM's messages in configWithFeedback. */
export const LIKED_MESSAGE_ID = "7c9e6679742540de944be07fc1f90ae7";
export const NEW_MESSAGE_ID = "0f8fad5bd9cb469fa16570867728950e";

/** A chat session with an LLMClient that takes feedback, whose first answer the person likes. */
export const configWithFeedback = makeConfig({
  llmclient: { ...config.llmclient, feedback: { buttons: true, swipe: true } },
  history: {
    ...config.history,
    chat_history: [
      { role: "assistant", content: "Welcome to Stackademy! How can I help you today?" },
      { role: "user", content: "Do you offer any courses on AI?" },
      { role: "assistant", content: "Yes! CS210 Artificial Intelligence.", smarter_message_id: LIKED_MESSAGE_ID },
      { role: "user", content: "Who teaches it?" },
      { role: "assistant", content: "Dr. Patel teaches it.", smarter_message_id: NEW_MESSAGE_ID },
    ],
    feedback: [{ smarter_feedback: { smarter_message_id: LIKED_MESSAGE_ID, vote: "like" } }],
  },
});

/** A chat session with an LLMClient that keeps visitor profiles, learned from likes and dislikes. */
export const configWithProfile = makeConfig({
  llmclient: { ...config.llmclient, feedback: { buttons: true, swipe: true, profile: true } },
});

/** The feedback api's response: the vote, as it was saved. */
export function feedbackResponse(feedback: Contract.PromptChatApiFeedback) {
  return { data: { smarter_feedback: feedback }, api: "smarter.sh/v1" };
}

/** The ids of the LLM's messages that ask pairQuestion and topicsQuestion. */
export const PAIR_MESSAGE_ID = "93c5b7a1f0d24e0f8d0c6a1be2f4d713";
export const TOPICS_MESSAGE_ID = "1b9d6bcdbbfd4b2d9b5dab8dfbbd4bed";

/** A pair of things to compare, which waits for the person's answer. */
export const pairQuestion: Contract.PromptChatApiContentChoice = {
  smarter_message_id: PAIR_MESSAGE_ID,
  kind: "pair",
  question: "Which course description do you prefer?",
  options: [
    { title: "Short", content: "**CS210** Artificial Intelligence. Build a chatbot in six weeks." },
    { title: "Detailed", content: "**CS210** Artificial Intelligence.\n\n- search\n- machine learning\n- a chatbot" },
  ],
  min_picks: 0,
  max_picks: 2,
  allow_other: false,
  allow_no_opinion: true,
  status: "waiting",
  answer: null,
};

/** A multiple choice question of which the person picks up to two, one of them possibly an answer of their own. */
export const topicsQuestion: Contract.PromptChatApiContentChoice = {
  smarter_message_id: TOPICS_MESSAGE_ID,
  kind: "multiple_choice",
  question: "Which topics interest you?",
  options: [
    { title: "Programming", content: "" },
    { title: "Databases", content: "" },
    { title: "Statistics", content: "" },
  ],
  min_picks: 1,
  max_picks: 2,
  allow_other: true,
  status: "waiting",
  answer: null,
};

/** The LLM's message that asks a question. It only calls a tool, so the chat displays the question instead. */
function questionMessage({ smarter_message_id }: Contract.PromptChatApiContentChoice): ApiMessage {
  return { role: "assistant", content: "", smarter_message_id };
}

/** A chat session in which the person picked two topics, and which now waits for them to compare a pair. */
export const configWithQuestions = makeConfig({
  llmclient: { ...config.llmclient, feedback: { buttons: true, swipe: true } },
  history: {
    ...config.history,
    chat_history: [
      { role: "assistant", content: "Welcome to Stackademy! How can I help you today?" },
      { role: "user", content: "Which course suits me?" },
      questionMessage(topicsQuestion),
      { role: "user", content: "Programming, Robots" },
      questionMessage(pairQuestion),
    ],
    content_choices: [
      {
        smarter_content_choice: {
          ...topicsQuestion,
          status: "answered",
          answer: { smarter_message_id: TOPICS_MESSAGE_ID, picks: [1], other: "Robots" },
        },
      },
      { smarter_content_choice: pairQuestion },
    ],
  },
});

/** The id of the answer that a side-by-side pair shows, in configWithSideBySide. */
export const SIDE_BY_SIDE_MESSAGE_ID = "3b5d7f9a1c3e5b7d9f1a3c5e7b9d1f3a";

/** The control's answer, which the thread has, and which one of the pair shows. */
export const CONTROL_ANSWER = "Dr. Patel teaches CS210, on Tuesday and Thursday mornings.";

/** A side-by-side A/B test's pair: the control's answer, and a variant's, unnamed, in a random order. */
export const sideBySidePair: Contract.PromptChatApiContentChoice = {
  smarter_message_id: SIDE_BY_SIDE_MESSAGE_ID,
  kind: "pair",
  question: "Which answer do you prefer?",
  options: [
    { title: "Answer 1", content: "Dr. Patel." },
    { title: "Answer 2", content: CONTROL_ANSWER },
  ],
  min_picks: 0,
  max_picks: 2,
  allow_other: false,
  status: "waiting",
  answer: null,
  side_by_side: true,
};

/** A chat session whose last answer is shown beside a variant's, for the person to pick the one they prefer. */
export const configWithSideBySide = makeConfig({
  llmclient: { ...config.llmclient, feedback: { buttons: true, swipe: false } },
  history: {
    ...config.history,
    chat_history: [
      { role: "assistant", content: "Welcome to Stackademy! How can I help you today?" },
      { role: "user", content: "Who teaches CS210?" },
      { role: "assistant", content: CONTROL_ANSWER, smarter_message_id: SIDE_BY_SIDE_MESSAGE_ID },
    ],
    content_choices: [{ smarter_content_choice: sideBySidePair }],
  },
});

/** The ids of the messages that show the steps of an LLMClient's Interview. */
export const LISTS_MESSAGE_ID = "5e0c1f9a2b7d4e6f8a1b3c5d7e9f0a2b";
export const LOOP_MESSAGE_ID = "7a2c4e6f8b0d1f3a5c7e9b1d3f5a7c9e";
export const RATING_MESSAGE_ID = "2d4f6a8c0e1b3d5f7a9c1e3b5d7f9a0c";
export const WELCOME_STEP_MESSAGE_ID = "9b1d3f5a7c9e0b2d4f6a8c0e2b4d6f8a";

export const ORDER_MESSAGE_ID = "4c6e8a0b2d4f6a8c0e2b4d6f8a0c2e4b";

/** A step of an Interview whose mode is order: items with prices, of which the person orders up to 5 of each. */
export const orderStep: Contract.PromptChatApiContentChoice = {
  smarter_message_id: ORDER_MESSAGE_ID,
  kind: "multiple_choice",
  question: "Which pizzas would you like?",
  options: [
    { title: "Margherita", content: "", price: 12.5, currency: "EUR", max_quantity: 5 },
    { title: "Pepperoni", content: "", price: 14, currency: "EUR", max_quantity: 5 },
    { title: "Garlic bread", content: "", price: 4, currency: "EUR", max_quantity: null },
  ],
  min_picks: 0,
  max_picks: 11,
  allow_other: false,
  status: "waiting",
  answer: null,
};

export const CHECK_MESSAGE_ID = "6e8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e";

/** A step of an Interview whose mode is checklist: pass, fail or doesn't apply, and a note. */
export const checkStep: Contract.PromptChatApiContentChoice = {
  smarter_message_id: CHECK_MESSAGE_ID,
  kind: "check",
  question: "The fire exits are clear.",
  options: [
    { title: "Pass", content: "" },
    { title: "Fail", content: "" },
    { title: "Doesn't apply", content: "" },
  ],
  min_picks: 1,
  max_picks: 2,
  allow_other: true,
  status: "waiting",
  answer: null,
};

/** A step of a quiz, a multiple choice question, which the person has answered. */
export const listsStep: Contract.PromptChatApiContentChoice = {
  smarter_message_id: LISTS_MESSAGE_ID,
  kind: "multiple_choice",
  question: "What does len([1, 2, 3]) return?",
  options: [
    { title: "2", content: "" },
    { title: "3", content: "" },
    { title: "4", content: "" },
  ],
  min_picks: 1,
  max_picks: 1,
  allow_other: false,
  status: "answered",
  answer: { smarter_message_id: LISTS_MESSAGE_ID, picks: [2], other: "" },
};

/** A step of a quiz that the person answers in their own words, in the chat's message box. */
export const loopStep: Contract.PromptChatApiContentChoice = {
  smarter_message_id: LOOP_MESSAGE_ID,
  kind: "text",
  question: "In your own words, what does a for loop do?",
  options: [],
  min_picks: 1,
  max_picks: 1,
  allow_other: true,
  status: "waiting",
  answer: null,
};

/** A step of a survey that rates something, from 1 to 5. */
export const ratingStep: Contract.PromptChatApiContentChoice = {
  smarter_message_id: RATING_MESSAGE_ID,
  kind: "rating",
  question: "How useful was this course?",
  options: ["1", "2", "3", "4", "5"].map((title) => ({ title, content: "" })),
  min_picks: 1,
  max_picks: 1,
  allow_other: false,
  scale: 5,
  status: "waiting",
  answer: null,
};

/** A step of a survey that asks nothing: the person reads it, and continues. */
export const welcomeStep: Contract.PromptChatApiContentChoice = {
  smarter_message_id: WELCOME_STEP_MESSAGE_ID,
  kind: "content",
  question: "Welcome to the course survey. It takes two minutes.",
  options: [],
  min_picks: 0,
  max_picks: 0,
  allow_other: false,
  status: "waiting",
  answer: null,
};

/** How far the person is through a timed quiz: one of its three steps is answered. */
export const quizProgress: Contract.PromptChatApiInterviewProgress = {
  name: "python_basics",
  mode: "quiz",
  status: "in_progress",
  answered: 1,
  steps: 3,
  deadline: "2026-12-20T15:20:00+00:00",
  score: null,
  max_score: null,
  passed: null,
};

/**
 * How far the person is through an order whose items come from a Catalog: at its cart step, whose cart the LLM filled
 * with two large margheritas, one without basil, and two colas. Copied from a real response of a local platform.
 */
export const orderProgress: Contract.PromptChatApiInterviewProgress = {
  name: "pizza_cart_order",
  mode: "order",
  status: "in_progress",
  answered: 0,
  steps: 2,
  deadline: null,
  score: null,
  max_score: null,
  passed: null,
  cart: {
    currency: "CAD",
    lines: [
      {
        line_id: 1,
        item_id: "margherita",
        name: "Margherita",
        quantity: 1,
        options: ["Size: Large", "Extra toppings: Mushrooms"],
        removals: [],
        note: "",
        unit_price: "16.75",
        total: "16.75",
      },
      {
        line_id: 2,
        item_id: "margherita",
        name: "Margherita",
        quantity: 1,
        options: ["Size: Large", "Extra toppings: Mushrooms"],
        removals: ["basil"],
        note: "",
        unit_price: "16.75",
        total: "16.75",
      },
      {
        line_id: 3,
        item_id: "cola",
        name: "Cola",
        quantity: 2,
        options: [],
        removals: [],
        note: "",
        unit_price: "2.00",
        total: "4.00",
      },
    ],
    subtotal: "37.50",
  },
};

/** The message that shows a step: the step's prompt, which the chat doesn't repeat beneath it. */
function stepMessage({ smarter_message_id, question }: Contract.PromptChatApiContentChoice): ApiMessage {
  return { role: "assistant", content: question, smarter_message_id };
}

/** A chat session that holds a timed quiz: the person answered its first step, and its text step waits. */
export const configWithInterview = makeConfig({
  history: {
    ...config.history,
    chat_history: [
      { role: "user", content: "Start" },
      stepMessage(listsStep),
      { role: "user", content: "3" },
      stepMessage(loopStep),
    ],
    content_choices: [{ smarter_content_choice: listsStep }, { smarter_content_choice: loopStep }],
    interview: quizProgress,
  },
});

/** The response of a prompt that the LLMClient's Interview answered, with its next step and its progress. */
export function promptInterviewResponse(
  step: Contract.PromptChatApiContentChoice,
  progress: Contract.PromptChatApiInterviewProgress,
) {
  const response = promptResponse([stepMessage(step)]);
  return { ...response, data: { ...response.data, smarter_content_choice: step, smarter_interview: progress } };
}

/** A note of the LLMClient's Interview, which the chat displays in sandbox mode, in a style of its own. */
function interviewNote(content: string): ApiMessage {
  return { role: "smarter", content, smarter_source: "interview" };
}

/** A chat session whose LLMClient holds a quiz: the person answered its first step, and its second one waits. */
export const configWithInterviewNotes = makeConfig({
  history: {
    ...config.history,
    chat_history: [
      { role: "user", content: "Start" },
      interviewNote("Smarter started the Interview python_basics, a quiz: attempt 1."),
      interviewNote("Smarter asked step lists, a multipleChoice step."),
      { role: "assistant", content: "What does len([1, 2, 3]) return?" },
      { role: "user", content: "3" },
      interviewNote("Smarter saved the answer to step lists: 3. It is right: 1 of 1 points."),
      interviewNote("Step lists's rule for the answers correct says that step explain_loop follows."),
      interviewNote("Smarter asked step explain_loop, a text step."),
      { role: "assistant", content: "In your own words, what does a for loop do?" },
    ],
  },
});

/** The messages that the prompt api adds to the thread, in body.smarter.messages. */
export const responseMessages: ApiMessage[] = [
  { role: "smarter", content: "Smarter selected the stackademy_sql plugin." },
  { role: "assistant", content: "We offer CS210 Artificial Intelligence, for $700.00." },
];

const ENVELOPE = { api: "smarter.sh/v1", metadata: { command: "prompt", thing: "LLMClient" } };

/** A chat completion, in the format of the OpenAI api, whose last message is the response. */
function completion(messages: ApiMessage[], overrides: Record<string, unknown> = {}) {
  return {
    id: "chatcmpl-123",
    object: "chat.completion",
    choices: [{ index: 0, finish_reason: "stop", message: messages[messages.length - 1] }],
    ...overrides,
  };
}

/**
 * The prompt api's response, version 2: the messages that the prompt added to the thread, and the
 * completion, whose fields, e.g. its choices and usage, can be overridden.
 */
export function promptResponse(
  messages: ApiMessage[] = responseMessages,
  status = 200,
  overrides: Record<string, unknown> = {},
) {
  return {
    data: {
      contract: 2,
      status,
      messages,
      completion: completion(messages, overrides),
      plugins: ["stackademy_sql"],
      tools: ["smarter_plugin_0000000016"],
    },
    ...ENVELOPE,
  };
}

/** The prompt api's response, version 2, in the web console's workbench: with the request sent to the LLM provider. */
export function workbenchPromptResponse(messages: ApiMessage[] = responseMessages) {
  const response = promptResponse(messages);
  return { ...response, data: { ...response.data, smarter_provider_request: providerRequest() } };
}

/** An MCP tool call that waits for the user to allow or deny it. */
export const toolConfirmation: Contract.PromptChatApiToolConfirmation = {
  toolCallId: "call_Xb3k9",
  server: "github",
  tool: "create_issue",
  arguments: { title: "Fix the login page", labels: ["bug"] },
};

/**
 * A tool call that waits for one of the LLMClient's approvers, as the platform's confirmation_of() builds it: the
 * resource's name as its server, and when the request expires.
 */
export const approvalConfirmation: Contract.PromptChatApiToolConfirmation = {
  toolCallId: "call_Ap7q2",
  server: "stackademy_sql",
  tool: "stackademy_sql",
  arguments: { course: "Python 101", seats: 2 },
  waitsFor: "approver",
  expiresAt: "2026-12-24T09:30:00Z",
};

/** The response of a prompt that paused for one of the LLMClient's approvers. */
export function promptApprovalResponse(confirmation: Contract.PromptChatApiToolConfirmation = approvalConfirmation) {
  const messages: ApiMessage[] = [
    {
      role: "smarter",
      content: `Waiting for an approver to allow ${confirmation.tool} of ${confirmation.server} to run. You may cancel the request, which denies it.`,
    },
  ];
  const response = promptResponse(messages, 200, {
    choices: [{ index: 0, finish_reason: "tool_calls", message: { role: "assistant", content: null } }],
  });
  return { ...response, data: { ...response.data, confirmation } };
}

const APPROVAL_QUESTION: ApiMessage = { role: "user", content: "Book two seats in Python 101." };

/** A session whose tool call waits for one of the LLMClient's approvers, as the config api returns it. */
export const configWaitingForApproval = makeConfig({
  history: {
    ...config.history,
    chat_history: [chatHistory[0], chatHistory[1], APPROVAL_QUESTION],
    approval: approvalConfirmation,
  },
});

/** The reply that the worker added to the session once the approver allowed the call. */
export const APPROVED_REPLY = "Done: two seats in Python 101 are booked for you.";

/** The same session once an approver decided the call, and the worker finished the prompt. */
export const configApprovalDecided = makeConfig({
  history: {
    ...config.history,
    chat_history: [chatHistory[0], chatHistory[1], APPROVAL_QUESTION, { role: "assistant", content: APPROVED_REPLY }],
    approval: null,
  },
});

const CONFIRMATION_MESSAGES: ApiMessage[] = [
  {
    role: "smarter",
    content: "Waiting for you to allow create_issue of the github MCP server to run. Send a new message to decline it.",
  },
];

/** The response of a prompt that paused for the user to allow or deny an MCP tool call. */
export function promptConfirmationResponse(confirmation: Contract.PromptChatApiToolConfirmation = toolConfirmation) {
  const response = promptResponse(CONFIRMATION_MESSAGES, 200, {
    choices: [{ index: 0, finish_reason: "tool_calls", message: { role: "assistant", content: null } }],
  });
  return { ...response, data: { ...response.data, confirmation } };
}

/**
 * The prompt api's response, version 1: an AWS Lambda style response, whose body is a JSON string,
 * with Smarter's messages in body.smarter.messages.
 */
export function promptResponseV1(
  messages: ApiMessage[] = responseMessages,
  statusCode = 200,
  overrides: Record<string, unknown> = {},
) {
  const body = { ...completion(messages, overrides), smarter: { plugins: ["stackademy_sql"], messages } };
  return {
    data: {
      isBase64Encoded: false,
      statusCode,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    ...ENVELOPE,
  };
}

const MAX_TOKENS_MESSAGES: ApiMessage[] = [
  { role: "assistant", content: "" },
  {
    role: "smarter",
    content: "openai prompt charges: 3538 prompt tokens, 256 completion tokens = 3794 total tokens charged.",
  },
];
const MAX_TOKENS_COMPLETION = {
  choices: [{ index: 0, finish_reason: "length", message: { role: "assistant", content: "" } }],
  usage: { completion_tokens: 256, completion_tokens_details: { reasoning_tokens: 256 } },
};

/**
 * The response of a prompt that a reasoning model stopped at the LLMClient's max tokens: it spent
 * them all reasoning, so its response is empty.
 */
export function promptMaxTokensResponse() {
  return promptResponse(MAX_TOKENS_MESSAGES, 200, MAX_TOKENS_COMPLETION);
}

/** The same, in version 1. */
export function promptMaxTokensResponseV1() {
  return promptResponseV1(MAX_TOKENS_MESSAGES, 200, MAX_TOKENS_COMPLETION);
}

/** A failed prompt's response, version 2: its messages, with a smarter_error message, and the error envelope. */
export function promptErrorResponse(message = "Incorrect API key provided.", status = 401) {
  return {
    data: {
      contract: 2,
      status,
      messages: [{ role: "smarter_error", content: `${status} error: ${message}` }],
      completion: null,
      plugins: [],
      tools: [],
    },
    error: { errorClass: "PromptChatApiErrorLLMProvider", description: message, status },
    ...ENVELOPE,
  };
}

/** A failed prompt's response, version 1: the provider's error, and the completion, with its smarter_error message. */
export function promptErrorResponseV1(message = "Incorrect API key provided.", statusCode = 401) {
  const response = {
    id: "chatcmpl-error",
    object: "chat.completion",
    smarter: { messages: [{ role: "smarter_error", content: `${statusCode} error: ${message}` }] },
  };
  return {
    data: {
      isBase64Encoded: false,
      statusCode,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: { status: statusCode, message }, response }),
    },
    ...ENVELOPE,
  };
}

/**
 * A chat session's conversation, as the request body that Smarter sends to the LLM provider, without Smarter's own
 * messages and fields: a workbench prompt's smarter_provider_request. See
 * smarter.apps.backoffice.provider.services.text_completion.lib.openai_compatible_harness.request_response.
 */
export function providerRequest(): Contract.PromptChatApiProviderRequest {
  return {
    model: "gpt-4o-mini",
    temperature: 0.5,
    max_completion_tokens: 2048,
    tools: [
      {
        type: "function",
        function: {
          name: "smarter_plugin_0000000001",
          description: "Stackademy's course catalogue.",
          parameters: { type: "object", properties: { description: { type: "string" } } },
        },
      },
    ],
    tool_choice: "auto",
    messages: [
      { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
      { role: "user", content: "Do you offer any courses on AI?" },
      {
        role: "assistant",
        tool_calls: [
          {
            id: "call_1",
            type: "function",
            function: { name: "smarter_plugin_0000000001", arguments: '{"description":"AI"}' },
          },
        ],
      },
      {
        role: "tool",
        name: "smarter_plugin_0000000001",
        tool_call_id: "call_1",
        content: '[{"course_code": "CS210"}]',
      },
      { role: "assistant", content: "Yes: CS210, Artificial Intelligence." },
    ],
  };
}

/** An error of the configuration or prompt apis, other than a failed prompt. */
export function apiErrorResponse(
  description = "LLMClient not found.",
  status = 404,
  errorClass = "PromptChatApiErrorNotFound",
) {
  return { error: { errorClass, description, status }, ...ENVELOPE };
}

/** A small png, as a data url, so that the stories' images need no network. */
export const IMAGE_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABaCAIAAACwpMoFAAABK0lEQVR42u3b0S0DAACE4ZulL7zfMIg2JUiZohoVBMEUKghC05rubGCA6598G/yPl1N2jGLKrlFM2TOKKftGMWVoFFNGRjFlbBRTDoxiyqFRTDkyiinHRjHlxCimTIxiyqlRTDkzimlre4BiBCYwCAwCg8AgMAgMAhMYBAaBQWAQGATGP4EzNYop50YxZWYUUy6MYsrcKKZcGsWUK6OYcm0UU26MYsqtUUy5M4op90Yx5cEopjwaxZQnoxh7MIM/CAwCg8AgMAgMAhMYBAaBQWAQGAQGgTf4XfhsFFMWRjHlxSimvBrFlDejmPJuFFM+jGLKp1FM+TKKKd9GMeXHKKYsjWLKyiimrI1iyq9RjD2YwR8EBoFBYBAYBAaBCQwCg8AgMAgMAoPAG+sPxer85czgf1MAAAAASUVORK5CYII=";

/** A chat session whose assistant replied with markdown images: one inline, one linked. */
export const configWithImages = makeConfig({
  history: {
    ...config.history,
    chat_history: [
      { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
      { role: "user", content: "Show me the course banner." },
      {
        role: "assistant",
        content: `Here is the course banner:\n\n![CS210 course banner](${IMAGE_DATA_URL})\n\nand the catalogue, linked:\n\n[![the catalogue](${IMAGE_DATA_URL})](https://stackademy.edu)`,
      },
    ],
  },
});

/**
 * The styles of an LLMClient (its manifest's spec.config.styles), as the config api returns them, with
 * snake_case keys: Stackademy's colors, logo, avatars and font.
 */
export const chatStyles: Contract.PromptChatApiStyles = {
  app_logo_url: "https://cdn.smarter.sh/images/logo/smarter-crop.png",
  assistant_avatar_url: "https://cdn.smarter.sh/images/logo/smarter-crop.png",
  user_avatar_url: "https://cdn.smarter.sh/images/user-avatar.png",
  app_background_image_url: "https://cdn.smarter.sh/images/stackademy-background.png",
  app_background_image_size: "cover",
  google_font: "Nunito",
  font_size: "15px",
  border_radius: "16px",
  conversation_header: { background_color: "#14213d", color: "#ffffff", info_color: "#fca311" },
  message_list: { background_color: "rgba(255, 255, 255, 0.85)", color: "#14213d" },
  incoming_message: { background_color: "#e5e5e5", color: "#14213d", link_color: "#0b57d0" },
  outgoing_message: { background_color: "#fca311", color: "#14213d" },
  message_input: { background_color: "#ffffff", editor_background_color: "#f1f1f1", placeholder_color: "#6c757d" },
  buttons: { color: "#fca311" },
  typing_indicator: { color: "#fca311" },
};

/** A chat session with an LLMClient that has styles, whose assistant has replied. */
export const configWithStyles = makeConfig({
  llmclient: { ...config.llmclient, styles: chatStyles },
  history: {
    ...config.history,
    chat_history: [
      { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
      { role: "user", content: "Do you offer any courses on AI?" },
      {
        role: "assistant",
        content: "Yes! **CS301 Applied AI** starts next month. See the [catalogue](https://stackademy.edu).",
      },
    ],
  },
});

/** A configuration whose history has a code block, which is highlighted, with a copy button. */
export const configWithCode = makeConfig({
  history: {
    ...config.history,
    chat_history: [
      { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
      { role: "user", content: "How do I enroll in CS210 from Python?" },
      {
        role: "assistant",
        content: 'Like this:\n\n```python\nimport stackademy\n\nstackademy.enroll("CS210")\n```',
      },
    ],
  },
});

/** A configuration whose history has math, in LaTeX, which is typeset: inline, and displayed. */
export const configWithMath = makeConfig({
  history: {
    ...config.history,
    chat_history: [
      { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
      { role: "user", content: "What is the Fibonacci sequence?" },
      {
        role: "assistant",
        content: String.raw`Each term is the sum of the two before it: \(F_n = F_{n-1} + F_{n-2}\), with \(F_0 = 0\) and \(F_1 = 1\). The ratio of consecutive terms approaches the golden ratio:

\[
\varphi = \lim_{n \to \infty} \frac{F_{n+1}}{F_n} = \frac{1 + \sqrt{5}}{2} \approx 1.618
\]`,
      },
    ],
  },
});

/** A configuration whose history has a mermaid code block, which is displayed as its diagram. */
export const configWithDiagram = makeConfig({
  history: {
    ...config.history,
    chat_history: [
      { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
      { role: "user", content: "How does enrollment work?" },
      {
        role: "assistant",
        content:
          "Like this:\n\n```mermaid\ngraph TD\n  A[Browse the catalogue] --> B{Prerequisites met?}\n" +
          "  B -->|Yes| C[Enroll in CS210]\n  B -->|No| D[Take CS110 first]\n  D --> C\n```",
      },
    ],
  },
});

/**
 * A configuration whose history has messages that are data: JSON, a Smarter manifest, CSV, and a long
 * code block, which is collapsed.
 */
export const configWithData = makeConfig({
  history: {
    ...config.history,
    chat_history: [
      { role: "system", content: "You are a helpful assistant. DO NOT GUESS." },
      {
        role: "user",
        content: '{"name": "Revolution Day", "subject": "Paper flags and a few fireworks.", "prefix": "rd"}',
      },
      {
        role: "assistant",
        content:
          "apiVersion: smarter.sh/v1\nkind: Plugin\nmetadata:\n  name: stackademy_sql\n  version: 1.0.0\n" +
          "spec:\n  selector:\n    directive: search_terms\n    searchTerms:\n      - course\n      - enroll\n",
      },
      { role: "user", content: "code,name,credits,price\nCS110,Python,3,$500\nCS210,Artificial Intelligence,4,$700" },
      {
        role: "assistant",
        content:
          "All of the courses:\n\n```python\n" +
          Array.from({ length: 40 }, (_, index) => `enroll("CS${100 + index}")`).join("\n") +
          "\n```",
      },
    ],
  },
});

/** The progress of a prompt that calls a tool and an MCP server, as the prompt api streams it. */
export const progressEvents = [
  { type: "llm_request", message: "Sending the prompt to the LLM", iteration: 1 },
  { type: "tool_requested", message: "Calling tool stackademy_sql", tool: "stackademy_sql", arguments: "{}" },
  {
    type: "mcp_tool_called",
    message: "Calling MCP server github: search_code",
    mcpclient: "github",
    tool: "search_code",
  },
  { type: "tool_responded", message: "Tool stackademy_sql responded", tool: "stackademy_sql" },
  { type: "llm_request", message: "Sending the tool results to the LLM", iteration: 2 },
];

/** A prompt api response as Server-Sent Events: its progress, keepalives, and then its result. */
export function promptEventStream(
  events: object[] = progressEvents,
  response: object = promptResponse(),
  status = 200,
): string {
  const frames = events.map((event) => `event: progress\ndata: ${JSON.stringify(event)}\n\n`);
  return [
    "retry: 3000\n\n",
    ...frames,
    ": keepalive\n\n",
    `event: result\ndata: ${JSON.stringify({ status, response })}\n\n`,
  ].join("");
}

/** The response of a prompt that paused for the user to answer one of the LLM's questions. */
export function promptQuestionResponse(question: Contract.PromptChatApiContentChoice = pairQuestion) {
  const response = promptResponse([questionMessage(question)], 200, {
    choices: [{ index: 0, finish_reason: "tool_calls", message: { role: "assistant", content: null } }],
  });
  return { ...response, data: { ...response.data, smarter_content_choice: question } };
}
