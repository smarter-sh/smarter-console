/** MSW request handlers for the Smarter api. See storybook/preview.ts and test/server.ts in the workspace. */
import { delay, http, HttpResponse } from "msw";

import { VERBOSE_PARAMETER } from "@/lib/api";
import type { ChatConfig, Contract } from "@/types";

import {
  CONFIG_URL,
  FEEDBACK_URL,
  PROMPT_URL,
  PROVIDER_REQUEST_URL,
  apiErrorResponse,
  config,
  configWithFeedback,
  configWithProfile,
  configWithSideBySide,
  configWithInterview,
  configWithInterviewNotes,
  configWithQuestions,
  configWithHistory,
  configWithData,
  configWithDiagram,
  configWithImages,
  configWithMath,
  configWithStyles,
  feedbackResponse,
  leanConfig,
  promptErrorResponse,
  promptEventStream,
  promptResponse,
  providerRequestResponse,
  sideBySidePair,
} from "./fixtures";

const eventStreamHeaders = { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" };

/** The config api, which returns the configuration's diagnostic parts only with ?verbose=true. */
function configHandler(chatConfig: ChatConfig) {
  return http.post(CONFIG_URL, ({ request }) => {
    const verbose = new URL(request.url).searchParams.get(VERBOSE_PARAMETER) === "true";
    return HttpResponse.json({ data: verbose ? chatConfig : leanConfig(chatConfig), api: "smarter.sh/v1" });
  });
}

/** The provider request api, which sandbox mode's download button calls. */
const providerRequestHandler = http.post(PROVIDER_REQUEST_URL, () => HttpResponse.json(providerRequestResponse()));

/** A new chat session, whose prompts succeed. */
export const chatHandlers = [
  configHandler(config),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
  providerRequestHandler,
];

/** A chat session in progress. */
export const historyHandlers = [
  configHandler(configWithHistory),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
  providerRequestHandler,
];

/** The LLM provider rejects the prompt. */
export const promptErrorHandlers = [
  configHandler(config),
  http.post(PROMPT_URL, () => HttpResponse.json(promptErrorResponse(), { status: 401 })),
];

/** The configuration never arrives. */
export const loadingHandlers = [
  http.post(CONFIG_URL, async () => {
    await delay("infinite");
    return HttpResponse.json({});
  }),
];

/** The LLMClient doesn't exist, or the user may not use it. */
export const configErrorHandlers = [
  http.post(CONFIG_URL, () => HttpResponse.json(apiErrorResponse(), { status: 404 })),
];

/** A chat session whose assistant replied with markdown images. */
export const imageHandlers = [
  configHandler(configWithImages),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];

/** A chat session with an LLMClient that has styles: a logo, avatars, a background image, a font and colors. */
export const stylesHandlers = [
  configHandler(configWithStyles),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];

/** A chat session whose assistant replied with a mermaid diagram. */
export const diagramHandlers = [
  configHandler(configWithDiagram),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];

/** A chat session whose messages are data: JSON, a manifest, CSV and a long code block. */
export const dataHandlers = [
  configHandler(configWithData),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];

/** A chat session whose assistant replied with math, in LaTeX. */
export const mathHandlers = [
  configHandler(configWithMath),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];

/**
 * The prompt api streams the prompt's progress, a step every second, and then its result. The
 * log stream sends the recent logs, and then a new one.
 */
export const streamingHandlers = [
  configHandler(config),
  http.post(PROMPT_URL, () => {
    const encoder = new TextEncoder();
    const frames = promptEventStream().split(/(?<=\n\n)/);
    const stream = new ReadableStream({
      async start(controller) {
        for (const frame of frames) {
          controller.enqueue(encoder.encode(frame));
          await delay(frame.startsWith("event: progress") ? 1000 : 0);
        }
        controller.close();
      },
    });
    return new HttpResponse(stream, { headers: eventStreamHeaders });
  }),
];

/** A chat session with an LLMClient that takes feedback. */
export const feedbackHandlers = [
  configHandler(configWithFeedback),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
  http.post(FEEDBACK_URL, async ({ request }) => {
    const body = (await request.json()) as Contract.PromptChatApiFeedbackRequest;
    return HttpResponse.json(feedbackResponse(body.smarter_feedback));
  }),
];

/** A chat session with an LLMClient that keeps visitor profiles, whose feedback api forgets the visitor. */
export const profileHandlers = [
  configHandler(configWithProfile),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
  http.post(FEEDBACK_URL, () => HttpResponse.json({ data: { smarter_forgotten: true }, api: "smarter.sh/v1" })),
];

/** A chat session whose last answer is shown beside a variant's, as a side-by-side A/B test's pair. */
export const sideBySideHandlers = [
  configHandler(configWithSideBySide),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
  http.post(FEEDBACK_URL, async ({ request }) => {
    const body = (await request.json()) as Contract.PromptChatApiPickRequest;
    const answer = body.smarter_content_choice_answer;
    const picked = { ...sideBySidePair, status: "answered" as const, answer };
    return HttpResponse.json({ data: { smarter_content_choice: picked } });
  }),
];

/** A chat session that holds a timed quiz, whose text step waits for the person's answer. */
export const interviewHandlers = [
  configHandler(configWithInterview),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];

/** A chat session whose LLMClient holds a quiz, with the notes of its Interview. */
export const interviewNoteHandlers = [
  configHandler(configWithInterviewNotes),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];

/** A chat session whose LLM asks questions that have options to pick from. */
export const questionHandlers = [
  configHandler(configWithQuestions),
  http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
];
