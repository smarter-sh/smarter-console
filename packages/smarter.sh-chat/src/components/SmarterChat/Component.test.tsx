import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRef, StrictMode } from "react";

import {
  CONFIG_URL,
  FEEDBACK_URL,
  LIKED_MESSAGE_ID,
  NEW_MESSAGE_ID,
  PROMPT_URL,
  SESSION_KEY,
  config,
  configWithCode,
  configWithDiagram,
  configWithImages,
  CONTROL_ANSWER,
  configWithFeedback,
  configWithProfile,
  SIDE_BY_SIDE_MESSAGE_ID,
  PAIR_MESSAGE_ID,
  LOOP_MESSAGE_ID,
  loopStep,
  promptInterviewResponse,
  quizProgress,
  ratingStep,
  promptQuestionResponse,
  configWithHistory,
  configWithStyles,
  chatStyles,
  leanConfig,
  progressEvents,
  promptEventStream,
  promptMaxTokensResponse,
  promptConfirmationResponse,
  promptApprovalResponse,
  configWaitingForApproval,
  configApprovalDecided,
  APPROVED_REPLY,
  apiErrorResponse,
  promptResponse,
  props,
  providerRequest,
  workbenchPromptResponse,
} from "@/mocks/fixtures";
import {
  chatHandlers,
  configErrorHandlers,
  feedbackHandlers,
  profileHandlers,
  sideBySideHandlers,
  historyHandlers,
  interviewHandlers,
  loadingHandlers,
  promptErrorHandlers,
  questionHandlers,
} from "@/mocks/handlers";
import { unauthorizedResponse, userTokenFor } from "@/mocks/userToken";
import { USER_TOKEN_HEADER, tokenUser } from "@/lib/userToken";
import { VISITOR_HEADER, VISITOR_ID_PATTERN } from "@/lib/visitor";
import { VISITOR_COOKIE_NAME } from "@/const";
import { server } from "@test/server";
import { BANTER_DELAY_MS, BANTER_INTERVAL_MS } from "@/lib/banter";
import { APPROVAL_FINISH_POLLS, APPROVAL_POLL_MS } from "@/components/SmarterChat/useApprovalWait";

import SmarterChat from "@/components/SmarterChat/Component";
import HeaderButton from "@/components/SmarterChat/HeaderButton";

vi.mock("mermaid", async () => ({ default: (await import("@/mocks/mermaid")).fakeMermaid }));

const WELCOME = "Welcome to Stackademy! How can I help you today?";

/** Types a message into the chat's input, and sends it with Enter. */
async function send(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.click(screen.getByRole("textbox", { name: "Message" }));
  await user.keyboard(`${text}{Enter}`);
}

/** The chat's root element, whose style has the LLMClient's styles' css variables. */
function chatRoot(): HTMLElement {
  return screen.getByRole("region", { name: "Chat" }).closest(".SmarterChat") as HTMLElement;
}

describe("SmarterChat", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    document.cookie = "csrftoken=the-csrf-token; path=/";
  });

  it("starts a new chat session with the LLMClient's welcome message and example prompts", async () => {
    server.use(...chatHandlers);
    render(<SmarterChat {...props} />);
    expect(screen.getByText("Configuring workbench...")).toBeInTheDocument();
    expect(await screen.findByText(WELCOME)).toBeInTheDocument();
    expect(screen.getByText("Some example prompts to get you started:")).toBeInTheDocument();
    expect(screen.getByText("Do you offer any courses on AI?", { selector: "li" })).toBeInTheDocument();
    expect(screen.getByText("Stackademy v1.0.0")).toBeInTheDocument();
    expect(screen.getByText("openai gpt-4o-mini with 2 additional tools")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "valid" })).toBeInTheDocument();
    expect(screen.getByText("(sandbox)")).toBeInTheDocument();
  });

  it("restores a chat session from its history, with its links", async () => {
    server.use(...historyHandlers);
    render(<SmarterChat {...props} />);
    const link = await screen.findByRole("link", { name: "the catalogue" });
    expect(link).toHaveAttribute("href", "https://stackademy.edu");
    expect(screen.getByText("Do you offer any courses on AI?")).toBeInTheDocument();
    // the tool's response, a JSON array, is pretty printed as a json code block.
    expect(screen.getByText('"CS210"')).toHaveClass("hljs-string");
    expect(screen.getAllByText("json")[0]).toHaveClass("smarter-chat-code-language");
  });

  it("saves likes and dislikes of the LLM's messages", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(FEEDBACK_URL, async ({ request }) => {
        expect(new URL(request.url).searchParams.get("session_key")).toBe(SESSION_KEY);
        const body = (await request.json()) as { smarter_feedback: unknown };
        bodies.push(body);
        return HttpResponse.json({ data: { smarter_feedback: body.smarter_feedback } });
      }),
      ...feedbackHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    // the welcome message has no id, so it takes no feedback.
    const likes = await screen.findAllByRole("button", { name: "I like this" });
    expect(likes).toHaveLength(2);
    expect(likes[0]).toHaveAttribute("aria-pressed", "true");
    await user.click(likes[0]);
    await waitFor(() => expect(likes[0]).toBeEnabled());
    expect(likes[0]).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getAllByRole("button", { name: "I don't like this" })[1]);
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies).toEqual([
      { session_key: SESSION_KEY, smarter_feedback: { smarter_message_id: LIKED_MESSAGE_ID, vote: null } },
      { session_key: SESSION_KEY, smarter_feedback: { smarter_message_id: NEW_MESSAGE_ID, vote: "dislike" } },
    ]);
  });

  it("sends the visitor's id, and forgets them, only when the page says that they agreed", async () => {
    const visitorIds: (string | null)[] = [];
    const forgetBodies: unknown[] = [];
    server.use(
      http.post(CONFIG_URL, async ({ request }) => {
        visitorIds.push(request.headers.get(VISITOR_HEADER));
        return HttpResponse.json({ data: configWithProfile });
      }),
      http.post(FEEDBACK_URL, async ({ request }) => {
        visitorIds.push(request.headers.get(VISITOR_HEADER));
        forgetBodies.push(await request.json());
        return HttpResponse.json({ data: { smarter_forgotten: true } });
      }),
      ...profileHandlers,
    );
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    const { unmount } = render(<SmarterChat {...props} profileConsent />);
    const forget = await screen.findByRole("button", { name: "Forget me" });
    const visitorId = visitorIds[0];
    expect(visitorId).toMatch(VISITOR_ID_PATTERN);
    expect(document.cookie).toContain(`${VISITOR_COOKIE_NAME}=${visitorId}`);
    await user.click(forget);
    expect(await screen.findByText("Forgotten")).toHaveAttribute("role", "status");
    expect(confirm).toHaveBeenCalledOnce();
    expect(forgetBodies).toEqual([{ session_key: SESSION_KEY, smarter_forget_me: true }]);
    // the request to forget names the visitor, and a new id takes the forgotten one's place.
    expect(visitorIds[1]).toBe(visitorId);
    expect(document.cookie).not.toContain(`${VISITOR_COOKIE_NAME}=${visitorId}`);
    expect(document.cookie).toMatch(new RegExp(`${VISITOR_COOKIE_NAME}=[0-9a-f]{32}`));
    unmount();

    // without consent, the chat sends no id, and offers nothing to forget.
    visitorIds.length = 0;
    render(<SmarterChat {...props} />);
    expect(await screen.findByText(WELCOME)).toBeInTheDocument();
    expect(visitorIds).toEqual([null]);
    expect(screen.queryByRole("button", { name: "Forget me" })).not.toBeInTheDocument();
  });

  it("forgets nothing when the visitor changes their mind, and reports a failure in the thread", async () => {
    server.use(
      http.post(FEEDBACK_URL, () =>
        HttpResponse.json(apiErrorResponse("The request to forget is invalid.", 400), { status: 400 }),
      ),
      ...profileHandlers,
    );
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    const user = userEvent.setup();
    render(<SmarterChat {...props} profileConsent />);
    const forget = await screen.findByRole("button", { name: "Forget me" });
    await user.click(forget);
    expect(screen.queryByText("Forgotten")).not.toBeInTheDocument();
    await user.click(forget);
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(forget).toBeEnabled());
    expect(screen.queryByText("Forgotten")).not.toBeInTheDocument();
    expect(await screen.findByText(/The request to forget is invalid\./)).toBeInTheDocument();
  });

  it("shows a side-by-side pair in place of its answer, and saves the pick as feedback", async () => {
    const bodies: unknown[] = [];
    let prompts = 0;
    server.use(
      http.post(FEEDBACK_URL, async ({ request }) => {
        bodies.push(await request.clone().json());
        return undefined;
      }),
      http.post(PROMPT_URL, () => {
        prompts += 1;
        return undefined;
      }),
      ...sideBySideHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    expect(await screen.findByText("Which answer do you prefer?")).toBeInTheDocument();
    // the control's answer is shown once, as one of the pair, and the message has no like or dislike of its own.
    expect(screen.getAllByText(CONTROL_ANSWER)).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "I like this" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "I prefer Answer 2" }));
    expect(await screen.findByText("Your choice")).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        session_key: SESSION_KEY,
        smarter_content_choice_answer: { smarter_message_id: SIDE_BY_SIDE_MESSAGE_ID, picks: [2], other: "" },
      },
    ]);
    expect(prompts).toBe(0);
    expect(screen.queryByRole("button", { name: "I prefer Answer 1" })).not.toBeInTheDocument();
  });

  it("undoes a vote that the platform doesn't save", async () => {
    server.use(
      http.post(FEEDBACK_URL, () => HttpResponse.json(apiErrorResponse(), { status: 404 })),
      ...feedbackHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    const likes = await screen.findAllByRole("button", { name: "I like this" });
    await user.click(likes[1]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Your feedback wasn't saved. Please try again.");
    expect(likes[1]).toHaveAttribute("aria-pressed", "false");
  });

  it("leaves a user's chat, rather than sending their vote for another user", async () => {
    let signedIn = "ada";
    const sent = vi.fn();
    const users: (string | null)[] = [];
    server.use(
      http.post(CONFIG_URL, ({ request }) => {
        users.push(tokenUser(request.headers.get(USER_TOKEN_HEADER)));
        return HttpResponse.json({ data: configWithFeedback });
      }),
      http.post(FEEDBACK_URL, () => {
        sent();
        return HttpResponse.json({ data: {} });
      }),
      ...feedbackHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} getUserToken={() => userTokenFor(signedIn)} />);
    const likes = await screen.findAllByRole("button", { name: "I like this" });
    signedIn = "bob";
    await user.click(likes[1]);
    // bob's own chat is loaded instead.
    await waitFor(() => expect(users).toEqual(["ada", "bob"]));
    expect(sent).not.toHaveBeenCalled();
  });

  it("asks for no feedback unless the LLMClient takes it", async () => {
    const withoutFeedback = { ...configWithFeedback, llmclient: config.llmclient };
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: withoutFeedback })));
    render(<SmarterChat {...props} />);
    expect(await screen.findByText("Dr. Patel teaches it.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "I like this" })).not.toBeInTheDocument();
  });

  it("displays the assistant's tool calls in sandbox mode, and hides them in production mode", async () => {
    server.use(...historyHandlers);
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    const tool = await screen.findByText("stackademy_sql", { selector: "summary code" });
    // eslint-disable-next-line testing-library/no-node-access -- the tool call is a details element of the message's html.
    expect(tool.closest("section")).toHaveClass("system-message");
    await user.click(screen.getByRole("button", { name: "Production" }));
    expect(screen.queryByText("stackademy_sql", { selector: "summary code" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sandbox" }));
    expect(screen.getByText("stackademy_sql", { selector: "summary code" })).toBeInTheDocument();
  });

  it("collapses a long code block, and shows all of it when its button is clicked", async () => {
    const code = Array.from({ length: 40 }, (_, index) => `print(${index})`).join("\n");
    const history = [{ role: "assistant", content: "```python\n" + code + "\n```" }];
    server.use(
      http.post(CONFIG_URL, () =>
        HttpResponse.json({ data: { ...config, history: { ...config.history, chat_history: history } } }),
      ),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    const expand = await screen.findByRole("button", { name: "Show all 40 lines" });
    await user.click(expand);
    expect(expand).toHaveTextContent("Show fewer lines");
    expect(expand).toHaveAttribute("aria-expanded", "true");
  });

  it("sends the user's message, and adds the response's messages", async () => {
    let body: { session_key: string; messages: { role: string; content: string }[] } | undefined;
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, async ({ request }) => {
        body = (await request.json()) as typeof body;
        return HttpResponse.json(promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);

    await send(user, "Any courses on AI?");

    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(screen.getByText("Smarter selected the stackademy_sql plugin.")).toBeInTheDocument();
    expect(body?.session_key).toBe(SESSION_KEY);
    expect(body?.messages).toEqual([{ role: "user", content: "Any courses on AI?" }]);
  });

  it("asks the user to allow an MCP tool call that the prompt paused for, and continues it with the answer", async () => {
    const bodies: { messages: unknown[]; confirmation?: { toolCallId: string; decision: string } }[] = [];
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, async ({ request }) => {
        bodies.push((await request.json()) as (typeof bodies)[number]);
        return HttpResponse.json(bodies.length === 1 ? promptConfirmationResponse() : promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);

    await send(user, "File a bug about the login page.");

    expect(await screen.findByText("Allow create_issue of the github MCP server to run?")).toBeInTheDocument();
    expect(bodies[0].confirmation).toBeUndefined();
    await user.click(screen.getByRole("button", { name: "Allow" }));

    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(bodies[1].confirmation).toEqual({ toolCallId: "call_Xb3k9", decision: "allow" });
    expect(screen.queryByRole("group", { name: "Tool call confirmation" })).not.toBeInTheDocument();
  });

  it("sends deny for a tool call that the user denies", async () => {
    const bodies: { confirmation?: { decision: string } }[] = [];
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, async ({ request }) => {
        bodies.push((await request.json()) as (typeof bodies)[number]);
        return HttpResponse.json(bodies.length === 1 ? promptConfirmationResponse() : promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "File a bug about the login page.");
    await user.click(await screen.findByRole("button", { name: "Deny" }));
    await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.");
    expect(bodies[1].confirmation?.decision).toBe("deny");
  });

  it("declines a tool call that waits when the user sends a new message instead", async () => {
    const bodies: { messages: { content: string }[]; confirmation?: unknown }[] = [];
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, async ({ request }) => {
        bodies.push((await request.json()) as (typeof bodies)[number]);
        return HttpResponse.json(bodies.length === 1 ? promptConfirmationResponse() : promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "File a bug about the login page.");
    await screen.findByRole("group", { name: "Tool call confirmation" });

    await send(user, "Never mind.");

    await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.");
    expect(bodies[1].confirmation).toBeUndefined();
    expect(bodies[1].messages.at(-1)?.content).toBe("Never mind.");
    expect(screen.queryByRole("group", { name: "Tool call confirmation" })).not.toBeInTheDocument();
  });

  it("waits for an approver, accepts no new message, and displays the worker's reply once the call is decided", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      // the session's configuration: before the prompt, while the call waits, and once the approver decided it.
      let state: "before" | "waiting" | "decided" = "before";
      const configs = { before: config, waiting: configWaitingForApproval, decided: configApprovalDecided };
      server.use(
        http.post(CONFIG_URL, () => HttpResponse.json({ data: configs[state] })),
        http.post(PROMPT_URL, () => {
          state = "waiting";
          return HttpResponse.json(promptApprovalResponse());
        }),
      );
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<SmarterChat {...props} />);
      await screen.findByText(WELCOME);
      await send(user, "Book two seats in Python 101.");

      const group = await screen.findByRole("group", { name: "Waiting for approval" });
      expect(group).toHaveTextContent("Waiting for an approver to allow stackademy_sql of stackademy_sql to run.");
      expect(group).toHaveTextContent("If nobody decides by");
      expect(screen.queryByRole("button", { name: "Allow" })).not.toBeInTheDocument();
      expect(screen.getByRole("textbox", { name: "Message" })).toHaveAttribute("contenteditable", "false");

      // still waiting: nothing changes.
      await act(() => vi.advanceTimersByTimeAsync(APPROVAL_POLL_MS));
      expect(screen.getByRole("group", { name: "Waiting for approval" })).toBeInTheDocument();

      state = "decided";
      await act(() => vi.advanceTimersByTimeAsync(APPROVAL_POLL_MS));
      expect(await screen.findByText(APPROVED_REPLY)).toBeInTheDocument();
      expect(screen.queryByRole("group", { name: "Waiting for approval" })).not.toBeInTheDocument();
      expect(screen.getByRole("textbox", { name: "Message" })).toHaveAttribute("contenteditable", "true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("cancels a request for approval with a deny, then displays the worker's reply", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const bodies: { confirmation?: { toolCallId: string; decision: string } }[] = [];
      let decided = false;
      server.use(
        http.post(CONFIG_URL, () =>
          HttpResponse.json({ data: decided ? configApprovalDecided : configWaitingForApproval }),
        ),
        http.post(PROMPT_URL, async ({ request }) => {
          bodies.push((await request.json()) as (typeof bodies)[number]);
          decided = true;
          return HttpResponse.json(
            promptResponse([{ role: "smarter", content: "You cancelled the request to run stackademy_sql." }]),
          );
        }),
      );
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<SmarterChat {...props} />);

      // a reloaded chat shows the call that still waits.
      await user.click(await screen.findByRole("button", { name: "Cancel the request" }));

      expect(bodies[0].confirmation).toEqual({ toolCallId: "call_Ap7q2", decision: "deny" });
      await act(() => vi.advanceTimersByTimeAsync(APPROVAL_POLL_MS));
      expect(await screen.findByText(APPROVED_REPLY)).toBeInTheDocument();
      expect(screen.queryByRole("group", { name: "Waiting for approval" })).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("displays the thread as it is when a decided call's prompt adds no reply", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      let decided = false;
      let configRequests = 0;
      // the request is decided, but its prompt failed to finish, so the history has no reply.
      const failed = { ...configWaitingForApproval, history: { ...configWaitingForApproval.history, approval: null } };
      server.use(
        http.post(CONFIG_URL, () => {
          configRequests += 1;
          return HttpResponse.json({ data: decided ? failed : configWaitingForApproval });
        }),
      );
      render(<SmarterChat {...props} />);
      await screen.findByRole("group", { name: "Waiting for approval" });
      // the chat's load, then its first poll, at once, while the call still waits.
      await waitFor(() => expect(configRequests).toBe(2));

      decided = true;
      for (let poll = 1; poll < APPROVAL_FINISH_POLLS; poll += 1) {
        await act(() => vi.advanceTimersByTimeAsync(APPROVAL_POLL_MS));
        expect(screen.getByRole("group", { name: "Waiting for approval" })).toBeInTheDocument();
      }
      await act(() => vi.advanceTimersByTimeAsync(APPROVAL_POLL_MS));
      await waitFor(() =>
        expect(screen.queryByRole("group", { name: "Waiting for approval" })).not.toBeInTheDocument(),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("displays the LLM's question, and sends the person's answer as their next message", async () => {
    const bodies: { messages: { content: string }[]; smarter_content_choice_answer?: unknown }[] = [];
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, async ({ request }) => {
        bodies.push((await request.json()) as (typeof bodies)[number]);
        return HttpResponse.json(bodies.length === 1 ? promptQuestionResponse() : promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "Describe CS210.");

    await user.click(await screen.findByRole("button", { name: "I prefer Short" }));

    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(bodies[0].smarter_content_choice_answer).toBeUndefined();
    expect(bodies[1].smarter_content_choice_answer).toEqual({
      smarter_message_id: PAIR_MESSAGE_ID,
      picks: [1],
      other: "",
    });
    expect(bodies[1].messages.at(-1)?.content).toBe("Short");
    expect(screen.getByRole("group", { name: "Short" })).toHaveTextContent("Your choice");
    expect(screen.queryByRole("button", { name: "Both" })).not.toBeInTheDocument();
  });

  it("restores the session's questions, and skips the one that waits when the person sends a message", async () => {
    const bodies: { smarter_content_choice_answer?: unknown }[] = [];
    server.use(
      http.post(PROMPT_URL, async ({ request }) => {
        bodies.push((await request.json()) as (typeof bodies)[number]);
        return HttpResponse.json(promptResponse());
      }),
      ...questionHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    expect(await screen.findByRole("checkbox", { name: "Programming" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Neither" })).toBeEnabled();

    await send(user, "Never mind.");

    expect(await screen.findByText("You didn't answer this question.")).toBeInTheDocument();
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0].smarter_content_choice_answer).toBeUndefined();
  });

  it.each([
    ["refuses", () => HttpResponse.json(apiErrorResponse(), { status: 400 })],
    ["never receives", () => HttpResponse.error()],
  ])("asks the question again when the platform %s the answer", async (_, response) => {
    server.use(http.post(PROMPT_URL, response), ...questionHandlers);
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await user.click(await screen.findByRole("button", { name: "Both" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Both" })).toBeEnabled());
    expect(screen.queryByText("Your choice")).not.toBeInTheDocument();
  });

  it("resumes an Interview where the person left it, with its progress, and its text step's message as the answer", async () => {
    const bodies: { messages: { content: string }[]; smarter_content_choice_answer?: unknown }[] = [];
    const next = { ...quizProgress, answered: 2 };
    server.use(
      http.post(PROMPT_URL, async ({ request }) => {
        bodies.push((await request.json()) as (typeof bodies)[number]);
        return HttpResponse.json(promptInterviewResponse(ratingStep, next));
      }),
      ...interviewHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    expect(await screen.findByText("1 of 3 answered")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Quiz progress" })).toHaveValue(1);
    expect(screen.getByText("Write your answer in the message box.")).toBeInTheDocument();
    // the step's message says its question, which isn't repeated beneath it.
    expect(screen.getAllByText(loopStep.question)).toHaveLength(1);

    await send(user, "It repeats code for each item.");

    expect(await screen.findByRole("button", { name: "4 of 5" })).toBeInTheDocument();
    expect(bodies[0].smarter_content_choice_answer).toEqual({
      smarter_message_id: LOOP_MESSAGE_ID,
      picks: [],
      other: "It repeats code for each item.",
    });
    expect(bodies[0].messages.at(-1)?.content).toBe("It repeats code for each item.");
    expect(screen.getByText("2 of 3 answered")).toBeInTheDocument();
    expect(screen.queryByText("Write your answer in the message box.")).not.toBeInTheDocument();
    expect(screen.queryByText("You didn't answer this question.")).not.toBeInTheDocument();
  });

  it("does not send an empty message", async () => {
    const prompt = vi.fn();
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, () => {
        prompt();
        return HttpResponse.json(promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "   ");
    expect(prompt).not.toHaveBeenCalled();
  });

  it("displays a failed prompt's error in the thread", async () => {
    server.use(...promptErrorHandlers);
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "hello");
    expect(await screen.findByText("401 error: Incorrect API key provided.")).toBeInTheDocument();
  });

  it("explains an empty response that reached the max tokens, in sandbox mode", async () => {
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, () => HttpResponse.json(promptMaxTokensResponse())),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "What is the weather in San Francisco?");

    const explanation = await screen.findByText(/The LLM reached this LLMClient's max tokens of 256/);
    expect(explanation).toHaveTextContent("so its response is empty. Raise defaultMaxTokens");

    await user.click(screen.getByRole("button", { name: "Production" }));
    expect(screen.queryByText(/The LLM reached this LLMClient's max tokens/)).not.toBeInTheDocument();
  });

  it("displays a network failure in the thread", async () => {
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, () => HttpResponse.error()),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "hello");
    expect(await screen.findByText("Failed to fetch")).toBeInTheDocument();
  });

  it("hides and shows the backend's messages, in production and sandbox mode", async () => {
    server.use(...chatHandlers);
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    expect(screen.getByText((config.llmclient.default_system_role ?? "").trim())).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Production" }));
    expect(screen.queryByText((config.llmclient.default_system_role ?? "").trim())).not.toBeInTheDocument();
    expect(screen.getByText(WELCOME)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sandbox" }));
    expect(screen.getByText((config.llmclient.default_system_role ?? "").trim())).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sandbox" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Production" })).toHaveAttribute("aria-pressed", "false");
  });

  it("downloads the latest prompt's LLM provider request, in sandbox mode only", async () => {
    server.use(
      http.post(PROMPT_URL, () => HttpResponse.json(workbenchPromptResponse())),
      ...chatHandlers,
    );
    const saved: { href: string; download: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      saved.push({ href: this.href, download: this.download });
    });
    let blob: Blob | undefined;
    URL.createObjectURL = vi.fn((value: Blob) => {
      blob = value;
      return "blob:http://localhost/request";
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    // there is none before the session's first prompt.
    expect(screen.getByRole("button", { name: "Download the LLM provider request" })).toBeDisabled();

    await send(user, "Do you offer any courses on AI?");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Download the LLM provider request" })).toBeEnabled(),
    );
    await user.click(screen.getByRole("button", { name: "Download the LLM provider request" }));
    await waitFor(() =>
      expect(saved).toEqual([
        { href: "blob:http://localhost/request", download: `${config.llmclient.name}-request.json` },
      ]),
    );
    expect(JSON.parse((await blob?.text()) ?? "")).toEqual(providerRequest());

    await user.click(screen.getByRole("button", { name: "Production" }));
    expect(screen.queryByRole("button", { name: "Download the LLM provider request" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sandbox" }));
    expect(screen.getByRole("button", { name: "Download the LLM provider request" })).toBeEnabled();
  });

  it.each([
    ["can't be read", ""],
    ["holds another LLMClient's session", "a".repeat(64)],
  ])("keeps the configuration's session when the session cookie %s", async (_case, cookieValue) => {
    const sessionKeys: Record<string, string | null> = {};
    const record = (name: string) => (request: Request) => {
      sessionKeys[name] = new URL(request.url).searchParams.get("session_key");
    };
    server.use(
      http.post(PROMPT_URL, ({ request }) => {
        record("prompt")(request);
        return HttpResponse.json(promptResponse());
      }),
      ...chatHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    // what a browser can show the page after the configuration arrives: no session cookie, or another LLMClient's,
    // e.g. from a cookie of a shorter path. With it, the platform would start a new session on every request.
    const expires = cookieValue ? new Date(Date.now() + 60_000) : new Date(0);
    for (const path of ["/", window.location.pathname]) {
      document.cookie = `${props.sessionCookieName}=${cookieValue}; path=${path}; expires=${expires.toUTCString()}`;
    }

    await send(user, "Do you offer any courses on AI?");
    await waitFor(() => expect(sessionKeys.prompt).toBe(config.session_key));

    const expired = new Date(0).toUTCString();
    for (const path of ["/", window.location.pathname]) {
      document.cookie = `${props.sessionCookieName}=; path=${path}; expires=${expired}`;
    }
  });

  it("keeps the chat's session when the configuration is refreshed", async () => {
    const sessionKeys: (string | null)[] = [];
    server.use(
      http.post(CONFIG_URL, ({ request }) => {
        sessionKeys.push(new URL(request.url).searchParams.get("session_key"));
        return HttpResponse.json({ data: config, api: "smarter.sh/v1" });
      }),
      ...chatHandlers,
    );
    const { rerender } = render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    document.cookie = `${props.sessionCookieName}=${"a".repeat(64)}; path=/`;

    rerender(<SmarterChat {...props} verbose />);
    await waitFor(() => expect(sessionKeys).toHaveLength(2));
    expect(sessionKeys[1]).toBe(config.session_key);
    document.cookie = `${props.sessionCookieName}=; path=/; expires=${new Date(0).toUTCString()}`;
  });

  it("sends only the new message: the platform keeps the session's thread", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(PROMPT_URL, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(promptResponse());
      }),
      ...chatHandlers,
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "Do you offer any courses on AI?");
    await waitFor(() => expect(bodies).toHaveLength(1));
    await send(user, "And on databases?");
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).toEqual({
      session_key: config.session_key,
      messages: [{ role: "user", content: "And on databases?" }],
    });
  });

  it("has no download button without the metadata toggle", async () => {
    server.use(...chatHandlers);
    render(<SmarterChat {...props} toggleMetadata={false} />);
    await screen.findByText(WELCOME);
    expect(screen.queryByRole("button", { name: "Download the LLM provider request" })).not.toBeInTheDocument();
  });

  it("has no metadata toggle unless asked for one", async () => {
    server.use(...chatHandlers);
    render(<SmarterChat {...props} toggleMetadata={false} />);
    await screen.findByText(WELCOME);
    expect(screen.queryByRole("group", { name: "Chat mode" })).not.toBeInTheDocument();
  });

  it("shows only the app name in the header in production mode", async () => {
    server.use(...chatHandlers);
    render(<SmarterChat {...props} toggleMetadata={false} />);
    await screen.findByText(WELCOME);
    expect(screen.getByText("Stackademy")).toBeInTheDocument();
    expect(screen.queryByText("Stackademy v1.0.0")).not.toBeInTheDocument();
    expect(screen.queryByText(/additional tools/)).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "valid" })).not.toBeInTheDocument();
    expect(screen.queryByText("(sandbox)")).not.toBeInTheDocument();
  });

  it("switches the header to the app name alone when switched to production mode", async () => {
    server.use(...chatHandlers);
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    expect(await screen.findByText("Stackademy v1.0.0")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Production/ }));
    expect(screen.getByText("Stackademy")).toBeInTheDocument();
    expect(screen.queryByText("openai gpt-4o-mini with 2 additional tools")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Sandbox/ }));
    expect(screen.getByText("Stackademy v1.0.0")).toBeInTheDocument();
  });

  it("displays only the conversation, as in production mode, without the metadata toggle", async () => {
    server.use(...chatHandlers);
    render(<SmarterChat {...props} toggleMetadata={false} />);
    await screen.findByText(WELCOME);
    expect(screen.queryByText((config.llmclient.default_system_role ?? "").trim())).not.toBeInTheDocument();
  });

  it("starts a new chat session without the old session's key", async () => {
    const bodies: { session_key: string; new_session?: boolean }[] = [];
    server.use(
      http.post(CONFIG_URL, async ({ request }) => {
        bodies.push((await request.json()) as { session_key: string });
        return HttpResponse.json({ data: config });
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    expect(bodies[0].new_session).toBeUndefined();
    await user.click(screen.getByRole("button", { name: "Start a new chat" }));
    await waitFor(() => expect(bodies.length).toBeGreaterThanOrEqual(2));
    // a signed-in user's latest session would otherwise continue.
    expect(bodies.at(-1)).toEqual({ session_key: "", new_session: true });
  });

  it("leaves the last user's chat when another user has signed in, and sends the message in their own", async () => {
    const threads: string[] = [];
    const session = (userId: string | null) => ({ ...config, session_key: `${userId}`.padEnd(64, "0") });
    const userOf = (request: Request) => tokenUser(request.headers.get(USER_TOKEN_HEADER));
    server.use(
      http.post(CONFIG_URL, ({ request }) => HttpResponse.json({ data: session(userOf(request)) })),
      http.post(PROMPT_URL, async ({ request }) => {
        threads.push(`${userOf(request)} ${await request.text()}`);
        return HttpResponse.json(promptResponse());
      }),
    );
    let signedIn: string | null = "ada";
    const getUserToken = () => (signedIn ? userTokenFor(signedIn) : null);
    const user = userEvent.setup();
    render(<SmarterChat {...props} getUserToken={getUserToken} />);
    await screen.findByText(WELCOME);
    await send(user, "a secret of ada");
    await waitFor(() => expect(threads).toHaveLength(1));
    await waitFor(() => expect(screen.queryByText("Configuring workbench...")).not.toBeInTheDocument());

    signedIn = "bob";
    await send(user, "hello from bob");
    await waitFor(() => expect(threads).toHaveLength(2));
    expect(threads[1]).toMatch(/^bob /);
    expect(threads[1]).toContain("hello from bob");
    expect(threads[1]).toContain(session("bob").session_key);
    expect(threads[1]).not.toContain("a secret of ada");
    expect(screen.queryByText("a secret of ada")).not.toBeInTheDocument();
    expect(await screen.findByText("hello from bob")).toBeInTheDocument();
  });

  it("sends every request with the page's own fetch", async () => {
    const sent = vi.spyOn(globalThis, "fetch");
    const urls: string[] = [];
    const pageFetch: typeof fetch = async (input) => {
      urls.push(String(input));
      return urls.length === 1 ? HttpResponse.json({ data: config }) : HttpResponse.json(promptResponse());
    };
    const user = userEvent.setup();
    render(<SmarterChat {...props} fetch={pageFetch} />);
    await screen.findByText(WELCOME);
    await send(user, "hello");
    await waitFor(() => expect(urls).toHaveLength(2));
    expect(urls[0]).toContain(CONFIG_URL);
    expect(sent).not.toHaveBeenCalled();
    sent.mockRestore();
  });

  it("asks the visitor to sign in when the LLMClient requires it", async () => {
    server.use(http.post(CONFIG_URL, () => unauthorizedResponse()));
    render(<SmarterChat {...props} getUserToken={() => null} />);
    expect(await screen.findByText("Please sign in to chat.")).toBeInTheDocument();
  });

  it("explains why the chat is unavailable when its configuration fails", async () => {
    server.use(...configErrorHandlers);
    render(<SmarterChat {...props} />);
    expect(await screen.findByText("LLMClient not found.")).toBeInTheDocument();
    expect(screen.getByText("Smarter Chat is not available")).toBeInTheDocument();
  });

  it("displays its own text in the language that it is asked for, but the LLMClient's as it is", async () => {
    server.use(...chatHandlers);
    render(<SmarterChat {...props} language="es-MX" />);
    expect(screen.getByText("Configurando el área de trabajo...")).toBeInTheDocument();
    expect(await screen.findByText(WELCOME)).toBeInTheDocument();
    expect(screen.getByText("Algunos prompts de ejemplo para empezar:")).toBeInTheDocument();
    expect(screen.getByText("openai gpt-4o-mini con 2 herramientas adicionales")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar un chat nuevo" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Modo del chat" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pruebas" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("textbox", { name: "Mensaje" })).toBeInTheDocument();
  });

  it("displays its own text in the page's language by default", async () => {
    server.use(...chatHandlers);
    document.documentElement.lang = "fr";
    render(<SmarterChat {...props} />);
    expect(await screen.findByText(WELCOME)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Démarrer un nouveau chat" })).toBeInTheDocument();
  });

  it("is still configuring while the configuration loads", () => {
    server.use(...loadingHandlers);
    render(<SmarterChat {...props} />);
    expect(screen.getByText("Configuring workbench...")).toBeInTheDocument();
  });

  it("shows the attach button unless the LLMClient turns it off", async () => {
    const llmclient: Partial<typeof config.llmclient> = { ...config.llmclient };
    delete llmclient.app_file_attachment;
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: { ...config, llmclient } })));
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    expect(screen.getByLabelText("Attach a file")).toBeInTheDocument();
  });

  it("sends an attached file's text", async () => {
    let lastMessage = "";
    server.use(
      http.post(CONFIG_URL, () =>
        HttpResponse.json({ data: { ...config, llmclient: { ...config.llmclient, app_file_attachment: true } } }),
      ),
      http.post(PROMPT_URL, async ({ request }) => {
        const body = (await request.json()) as { messages: { content: string }[] };
        lastMessage = body.messages.at(-1)!.content;
        return HttpResponse.json(promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    const file = new File(["print('hello')"], "hello.py", { type: "text/x-python" });
    await user.upload(screen.getByLabelText("Attach a file"), file);
    await waitFor(() => expect(lastMessage).toBe("print('hello')"));
    expect(screen.getByText("print('hello')")).toBeInTheDocument();
  });

  it("displays the prompt's progress while it runs, and replaces it with the response", async () => {
    let finish: () => void = () => {};
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, () => {
        const encoder = new TextEncoder();
        const [progress, result] = promptEventStream().split(": keepalive\n\n");
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode(progress));
            finish = () => {
              controller.enqueue(encoder.encode(result));
              controller.close();
            };
          },
        });
        return new HttpResponse(stream, { headers: { "Content-Type": "text/event-stream" } });
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "Any courses on AI?");

    expect(await screen.findByText("Calling MCP server github: search_code")).toBeInTheDocument();
    expect(screen.getByText("Calling tool stackademy_sql")).toBeInTheDocument();
    const last = progressEvents.at(-1)!.message;
    expect(screen.getAllByText(last).length).toBeGreaterThan(0);
    expect(screen.getByText(`Stanley: ${last}`)).toBeInTheDocument();
    // the current step has a spinner, and the steps before it have a check mark. Both are css.
    // eslint-disable-next-line testing-library/no-node-access -- the steps are styled by their css class.
    const steps = Array.from(document.querySelectorAll("section.smarter-progress-message"));
    expect(steps.map((step) => step.classList.contains("smarter-progress-message-active"))).toEqual(
      progressEvents.map((_, index) => index === progressEvents.length - 1),
    );
    expect(steps.slice(0, -1).every((step) => step.classList.contains("smarter-progress-message-done"))).toBe(true);

    finish();
    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(screen.queryByText("Calling tool stackademy_sql")).not.toBeInTheDocument();
  });

  it("replies with a chat bubble of idle banter, with a sparkle, while a prompt sends nothing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(Math, "random").mockReturnValue(0);
    try {
      server.use(
        http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
        http.post(PROMPT_URL, () => new Promise<Response>(() => {})),
      );
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<SmarterChat {...props} />);
      await screen.findByText(WELCOME);
      await send(user, "Any courses on AI?");
      expect(await screen.findByText("Stanley is typing")).toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(BANTER_DELAY_MS));
      const banter = await screen.findByText("Hang on while I flabberjabber the doohickey…");
      // eslint-disable-next-line testing-library/no-node-access -- the bubble and its sparkle are styled by their css class.
      expect(banter.closest("section.smarter-chat-banter-message.cs-message--incoming")).not.toBeNull();
      // eslint-disable-next-line testing-library/no-node-access -- the sparkle is decorative, hidden from the a11y tree.
      expect(banter.querySelector("svg.smarter-chat-banter-sparkle")).not.toBeNull();
      // the typing indicator still reports the prompt's own state.
      expect(screen.getByText("Stanley is typing")).toBeInTheDocument();

      // a new line every BANTER_INTERVAL_MS, in the same bubble.
      vi.mocked(Math.random).mockReturnValue(0.999999);
      await act(() => vi.advanceTimersByTimeAsync(BANTER_INTERVAL_MS));
      expect(await screen.findByText(/^Still here! Just pausing to /)).toBeInTheDocument();
      expect(screen.queryByText("Hang on while I flabberjabber the doohickey…")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("only shows that it is typing on a page that turned the banter off", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      server.use(
        http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
        http.post(PROMPT_URL, () => new Promise<Response>(() => {})),
      );
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<SmarterChat {...props} banter={false} />);
      await screen.findByText(WELCOME);
      await send(user, "Any courses on AI?");
      expect(await screen.findByText("Stanley is typing")).toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(BANTER_DELAY_MS + BANTER_INTERVAL_MS));
      expect(container.innerHTML).not.toContain("smarter-chat-banter");
      expect(screen.getByText("Stanley is typing")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("replies with idle banter soon after a prompt is sent, whatever its progress, until it finishes", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(Math, "random").mockReturnValue(0);
    let finish: () => void = () => {};
    try {
      server.use(
        http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
        http.post(PROMPT_URL, () => {
          const encoder = new TextEncoder();
          const [progress, result] = promptEventStream().split(": keepalive\n\n");
          const stream = new ReadableStream({
            start(controller) {
              controller.enqueue(encoder.encode(progress));
              finish = () => {
                controller.enqueue(encoder.encode(result));
                controller.close();
              };
            },
          });
          return new HttpResponse(stream, { headers: { "Content-Type": "text/event-stream" } });
        }),
      );
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<SmarterChat {...props} />);
      await screen.findByText(WELCOME);
      await send(user, "Any courses on AI?");
      const last = progressEvents.at(-1)!.message;
      expect(await screen.findByText(`Stanley: ${last}`)).toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(BANTER_DELAY_MS));
      expect(await screen.findByText("Hang on while I flabberjabber the doohickey…")).toBeInTheDocument();
      // the step is still reported in the typing indicator, not in the bubble.
      expect(screen.getByText(`Stanley: ${last}`)).toBeInTheDocument();

      // the response replaces the bubble.
      finish();
      expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
      expect(screen.queryByText("Hang on while I flabberjabber the doohickey…")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not ask for the prompt's progress unless asked to", async () => {
    let accept: string | null = null;
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, ({ request }) => {
        accept = request.headers.get("Accept");
        return HttpResponse.json(promptResponse());
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} streamProgress={false} />);
    await screen.findByText(WELCOME);
    await send(user, "hello");
    await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.");
    expect(accept).toBe("application/json");
  });

  it("hides the progress, but not the typing indicator's step, with the backend's messages", async () => {
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: config })),
      http.post(PROMPT_URL, () => {
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(promptEventStream().split(": keepalive")[0]));
          },
        });
        return new HttpResponse(stream, { headers: { "Content-Type": "text/event-stream" } });
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await user.click(screen.getByRole("button", { name: "Production" }));
    await send(user, "hello");
    expect(await screen.findByText(`Stanley: ${progressEvents.at(-1)!.message}`)).toBeInTheDocument();
    expect(screen.queryByText("Calling tool stackademy_sql")).not.toBeInTheDocument();
  });

  it("displays markdown images, sized for their chat bubble", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithImages })));
    render(<SmarterChat {...props} />);
    const banner = await screen.findByRole("img", { name: "CS210 course banner" });
    expect(banner).toHaveClass("smarter-chat-image");
    // a data url, which browsers don't open, so it isn't a link.
    expect(screen.queryByRole("link", { name: "CS210 course banner" })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "the catalogue" })).toHaveClass("smarter-chat-image");
    expect(screen.getByRole("link", { name: "the catalogue" })).toHaveAttribute("href", "https://stackademy.edu");
  });

  it("replaces a markdown image that fails to load with its description", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithImages })));
    render(<SmarterChat {...props} />);
    const catalogue = await screen.findByRole("img", { name: "the catalogue" });
    fireEvent.error(catalogue);
    expect(screen.queryByRole("img", { name: "the catalogue" })).not.toBeInTheDocument();
    // the link to the image's page stays, with the image's description.
    expect(screen.getByRole("link", { name: "the catalogue" })).toHaveAttribute("href", "https://stackademy.edu");
  });

  it("gives a width to a markdown image that loads without a size of its own", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithImages })));
    render(<SmarterChat {...props} />);
    const catalogue = await screen.findByRole("img", { name: "the catalogue" });
    // jsdom has no layout: the image is displayed, at 0x0, as an svg with only a viewBox is.
    catalogue.getClientRects = () => [new DOMRect(0, 0, 0, 0)] as unknown as DOMRectList;
    fireEvent.load(catalogue);
    expect(catalogue).toHaveClass("smarter-chat-image-unsized");
  });

  it("applies the LLMClient's styles: its colors, font, logo and avatars", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithStyles })));
    render(<SmarterChat {...props} />);
    await screen.findByText("CS301 Applied AI");
    const root = chatRoot();
    expect(root.style.getPropertyValue("--smarter-chat-header-bg")).toBe("#14213d");
    expect(root.style.getPropertyValue("--smarter-chat-outgoing-bg")).toBe("#fca311");
    expect(root.style.getPropertyValue("--smarter-chat-font-family")).toBe('"Nunito", system-ui, sans-serif');
    // the font's stylesheet link is added by an effect, which can run after the text is displayed.
    await waitFor(() =>
      // eslint-disable-next-line testing-library/no-node-access -- the font's stylesheet is a link in the page's head.
      expect(document.getElementById("smarter-chat-google-font")).toHaveAttribute(
        "href",
        expect.stringContaining("family=Nunito"),
      ),
    );
    expect(screen.getByRole("img", { name: "Stackademy" })).toHaveAttribute("src", chatStyles.app_logo_url);
    expect(screen.getAllByRole("img", { name: "Stanley" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: "You" })).toHaveAttribute("src", chatStyles.user_avatar_url);
  });

  it("hides a logo or avatar whose image fails to load", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithStyles })));
    render(<SmarterChat {...props} />);
    await screen.findByText("CS301 Applied AI");
    fireEvent.error(screen.getByRole("img", { name: "You" }));
    await waitFor(() => expect(screen.queryByRole("img", { name: "You" })).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "Stackademy" })).toBeInTheDocument();
  });

  it("has no logo, avatars or style variables without styles", async () => {
    server.use(...chatHandlers);
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    expect(chatRoot().getAttribute("style")).toBeFalsy();
    expect(screen.queryByRole("img", { name: "Stackademy" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Stanley" })).not.toBeInTheDocument();
  });

  it("highlights code blocks, and copies their code", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithCode })));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<SmarterChat {...props} />);
    const copy = await screen.findByRole("button", { name: "Copy code" });
    expect(screen.getByText("python")).toHaveClass("smarter-chat-code-language");
    expect(screen.getByText('"CS210"')).toHaveClass("hljs-string");

    fireEvent.click(copy);
    expect(writeText).toHaveBeenCalledWith('import stackademy\n\nstackademy.enroll("CS210")');
    await waitFor(() => expect(copy).toHaveTextContent("Copied!"));
  });

  it("displays mermaid code blocks as diagrams, and shows their code", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithDiagram })));
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    const diagram = await screen.findByRole("figure", { name: "Diagram" });
    expect(screen.getByText("mermaid")).toHaveClass("smarter-chat-code-language");
    expect(screen.getByText(/Browse the catalogue/, { selector: "pre code" })).not.toBeVisible();

    await user.click(screen.getByRole("button", { name: "Show the diagram's code" }));
    expect(diagram).not.toBeVisible();
    expect(screen.getByText(/Browse the catalogue/, { selector: "pre code" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Show the diagram" })).toHaveTextContent("Diagram");
  });

  it("adds the page's buttons to its header, after its own", async () => {
    server.use(...chatHandlers);
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <SmarterChat
        {...props}
        headerActions={
          <HeaderButton className="extra" onClick={onClick}>
            Docs
          </HeaderButton>
        }
      />,
    );
    await screen.findByText(WELCOME);
    const docs = screen.getByRole("button", { name: "Docs" });
    expect(docs).toHaveClass("smarter-chat-toolbar-button", "extra");
    await user.click(docs);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("puts a header button's label in its own element, and passes its ref to the button", async () => {
    server.use(...chatHandlers);
    const ref = createRef<HTMLButtonElement>();
    render(
      <SmarterChat
        {...props}
        headerActions={
          <>
            <HeaderButton ref={ref}>Help</HeaderButton>
            <HeaderButton aria-label="Icon only" />
          </>
        }
      />,
    );
    await screen.findByText(WELCOME);
    const help = screen.getByRole("button", { name: "Help" });
    expect(ref.current).toBe(help);
    expect(screen.getByText("Help")).toHaveClass("smarter-chat-toolbar-label");
    expect(screen.getByRole("button", { name: "Icon only" })).not.toHaveClass("smarter-chat-toolbar-button-labeled");
  });

  it("stays in the session that the page chose, without a cookie or a new chat button", async () => {
    const keys: string[] = [];
    server.use(
      http.post("*/config/", async ({ request }) => {
        const body = (await request.clone().json()) as { session_key: string };
        keys.push(body.session_key);
      }),
      ...chatHandlers,
    );
    render(<SmarterChat {...props} sessionKey={SESSION_KEY} sessionCookieName="chosen_session" />);
    await screen.findByText(WELCOME);
    expect(new Set(keys)).toEqual(new Set([SESSION_KEY]));
    expect(document.cookie).not.toContain("chosen_session=");
    expect(screen.queryByRole("button", { name: "Start a new chat" })).not.toBeInTheDocument();
  });

  it("passes the configuration, the mode and new chats to the page", async () => {
    server.use(...chatHandlers);
    const user = userEvent.setup();
    const onConfig = vi.fn();
    const onModeChange = vi.fn();
    const onNewChat = vi.fn();
    render(<SmarterChat {...props} onConfig={onConfig} onModeChange={onModeChange} onNewChat={onNewChat} />);
    await screen.findByText(WELCOME);
    await waitFor(() => expect(onConfig).toHaveBeenCalledWith(expect.objectContaining({ session_key: SESSION_KEY })));
    expect(onModeChange).toHaveBeenLastCalledWith(true);

    await user.click(screen.getByRole("button", { name: "Production" }));
    expect(onModeChange).toHaveBeenLastCalledWith(false);
    // the current mode's option changes nothing.
    const calls = onModeChange.mock.calls.length;
    await user.click(screen.getByRole("button", { name: "Production" }));
    expect(onModeChange).toHaveBeenCalledTimes(calls);

    await user.click(screen.getByRole("button", { name: "Start a new chat" }));
    expect(onNewChat).toHaveBeenCalledOnce();
    await waitFor(() => expect(onConfig).toHaveBeenCalledTimes(2));
  });

  it("reloads the configuration when the page asks it to, and the chat session continues", async () => {
    server.use(...chatHandlers);
    const { rerender } = render(<SmarterChat {...props} reloadKey={0} />);
    await screen.findByText("Stackademy v1.0.0");

    const renamed = { ...config, llmclient: { ...config.llmclient, app_name: "Stackademy Renamed" } };
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: renamed, api: "smarter.sh/v1" })));
    rerender(<SmarterChat {...props} reloadKey={0} />);
    expect(screen.getByText("Stackademy v1.0.0")).toBeInTheDocument();
    rerender(<SmarterChat {...props} reloadKey={1} />);
    expect(await screen.findByText("Stackademy Renamed v1.0.0")).toBeInTheDocument();
    expect(screen.getByText(WELCOME)).toBeInTheDocument();
  });

  it("shows what the platform wrote in the session by itself, when the page says so", async () => {
    server.use(...chatHandlers);
    const { rerender } = render(<SmarterChat {...props} historyKey={0} />);
    await screen.findByText("Stackademy v1.0.0");

    // a failed read keeps the thread, and says why in the browser's console.
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.post(CONFIG_URL, () => HttpResponse.error()));
    rerender(<SmarterChat {...props} historyKey={1} />);
    await waitFor(() => expect(logged).toHaveBeenCalled());
    logged.mockRestore();
    expect(screen.getByText(WELCOME)).toBeInTheDocument();

    const report = { role: "assistant", content: "The team has written three files." };
    const history = { ...config.history, chat_history: [...(config.history?.chat_history ?? []), report] };
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: { ...config, history }, api: "smarter.sh/v1" })));
    rerender(<SmarterChat {...props} historyKey={2} />);
    expect(await screen.findByText("The team has written three files.")).toBeInTheDocument();
  });

  it("logs a failed reload, and keeps the chat", async () => {
    server.use(...chatHandlers);
    const { rerender } = render(<SmarterChat {...props} reloadKey={0} />);
    await screen.findByText(WELCOME);
    server.use(...configErrorHandlers);
    rerender(<SmarterChat {...props} reloadKey={1} />);
    await waitFor(() =>
      expect(console.error).toHaveBeenCalledWith(expect.stringContaining("Failed to refresh"), expect.anything()),
    );
    expect(screen.getByText(WELCOME)).toBeInTheDocument();
  });

  it("keeps the latest configuration when an earlier reload finishes after it", async () => {
    server.use(...chatHandlers);
    const { rerender } = render(<SmarterChat {...props} reloadKey={0} />);
    await screen.findByText("Stackademy v1.0.0");

    let finishSlow: () => void = () => {};
    const slow = new Promise<void>((resolve) => (finishSlow = resolve));
    const named = (app_name: string) => ({ ...config, llmclient: { ...config.llmclient, app_name } });
    let requests = 0;
    server.use(
      http.post(CONFIG_URL, async () => {
        requests += 1;
        if (requests === 1) {
          await slow;
          return HttpResponse.json({ data: named("Stackademy Old") });
        }
        return HttpResponse.json({ data: named("Stackademy New") });
      }),
    );
    rerender(<SmarterChat {...props} reloadKey={1} />);
    await waitFor(() => expect(requests).toBe(1));
    rerender(<SmarterChat {...props} reloadKey={2} />);
    expect(await screen.findByText("Stackademy New v1.0.0")).toBeInTheDocument();
    await act(async () => finishSlow());
    expect(screen.getByText("Stackademy New v1.0.0")).toBeInTheDocument();
    expect(screen.queryByText("Stackademy Old v1.0.0")).not.toBeInTheDocument();
  });

  it("saves the session that it keeps in the cookie, when an earlier configuration's session arrives after it", async () => {
    // React's StrictMode starts the chat twice, as a page that remounts it can: two configurations, each with a new
    // session. The first one's arrives last, and must not replace the chat's session in the cookie, or the next
    // visit resumes that empty session instead of the chat.
    const discarded = { ...config, session_key: "b".repeat(64) };
    let finishSlow: () => void = () => {};
    const slow = new Promise<void>((resolve) => (finishSlow = resolve));
    let requests = 0;
    server.use(
      http.post(CONFIG_URL, async () => {
        requests += 1;
        if (requests === 1) {
          await slow;
          return HttpResponse.json({ data: discarded });
        }
        return HttpResponse.json({ data: config });
      }),
      ...chatHandlers,
    );
    render(
      <StrictMode>
        <SmarterChat {...props} />
      </StrictMode>,
    );
    await screen.findByText(WELCOME);
    await waitFor(() => expect(requests).toBe(2));
    await act(async () => finishSlow());
    expect(document.cookie).toContain(`${props.sessionCookieName}=${config.session_key}`);
    expect(document.cookie).not.toContain(discarded.session_key);
    document.cookie = `${props.sessionCookieName}=; path=${window.location.pathname}; expires=${new Date(0).toUTCString()}`;
  });

  it("saves the session's cookie for the page that it opened on, after the page has moved on", async () => {
    const originalPath = window.location.pathname;
    const chatPath = "/workbench/llm-clients/x/prompt/";
    window.history.pushState({}, "", chatPath);
    let finishSlow: () => void = () => {};
    const slow = new Promise<void>((resolve) => (finishSlow = resolve));
    server.use(
      http.post(CONFIG_URL, async () => {
        await slow;
        return HttpResponse.json({ data: config });
      }),
      ...chatHandlers,
    );
    render(<SmarterChat {...props} />);
    // a single-page app's navigation, while the configuration loads.
    window.history.pushState({}, "", "/another-page/");
    await act(async () => finishSlow());
    await screen.findByText(WELCOME);
    expect(document.cookie).not.toContain(config.session_key);
    window.history.pushState({}, "", chatPath);
    expect(document.cookie).toContain(`${props.sessionCookieName}=${config.session_key}`);
    document.cookie = `${props.sessionCookieName}=; path=${chatPath}; expires=${new Date(0).toUTCString()}`;
    window.history.pushState({}, "", originalPath);
  });

  it("logs its steps in debug mode", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    server.use(...chatHandlers);
    render(<SmarterChat {...props} debugMode />);
    await screen.findByText(WELCOME);
    await waitFor(() => expect(log).toHaveBeenCalledWith(expect.any(String), "chat started", expect.anything()));
  });

  it("logs its steps when the LLMClient's configuration is in debug mode", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: { ...config, debug_mode: true } })),
      http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await send(user, "Any courses on AI?");
    await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.");
    expect(log).toHaveBeenCalledWith(expect.any(String), "prompt response", expect.anything());
  });

  it("starts without a welcome message, a system role or tools, and with a default version", async () => {
    const bare = {
      ...config,
      llmclient: {
        ...config.llmclient,
        app_welcome_message: null,
        default_system_role: null,
        version: "",
        total_tools: 0,
      },
    };
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: bare })));
    render(<SmarterChat {...props} />);
    expect(await screen.findByText("Stackademy v1.0.0")).toBeInTheDocument();
    expect(screen.getByText("openai gpt-4o-mini")).toBeInTheDocument();
    expect(screen.queryByText(WELCOME)).not.toBeInTheDocument();
  });

  it("hides the response's backend messages in production mode", async () => {
    server.use(...chatHandlers);
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await user.click(screen.getByRole("button", { name: "Production" }));
    await send(user, "Any courses on AI?");
    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(screen.queryByText("Smarter selected the stackademy_sql plugin.")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sandbox" }));
    expect(screen.getByText("Smarter selected the stackademy_sql plugin.")).toBeInTheDocument();
  });

  it("sends nothing when no file is chosen", async () => {
    const prompt = vi.fn();
    server.use(
      http.post(CONFIG_URL, () =>
        HttpResponse.json({ data: { ...config, llmclient: { ...config.llmclient, app_file_attachment: true } } }),
      ),
      http.post(PROMPT_URL, () => {
        prompt();
        return HttpResponse.json(promptResponse());
      }),
    );
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    fireEvent.change(screen.getByLabelText("Attach a file"), { target: { files: [] } });
    expect(prompt).not.toHaveBeenCalled();
  });

  it("ignores errors of other elements, and an avatar's image that fails to load again", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithStyles })));
    render(<SmarterChat {...props} />);
    await screen.findByText("CS301 Applied AI");
    fireEvent.error(screen.getByRole("textbox", { name: "Message" }));
    expect(screen.getByRole("img", { name: "You" })).toBeInTheDocument();
    // the image fails twice before the avatar is hidden.
    const avatar = screen.getByRole("img", { name: "You" });
    act(() => {
      avatar.dispatchEvent(new Event("error"));
      avatar.dispatchEvent(new Event("error"));
    });
    await waitFor(() => expect(screen.queryByRole("img", { name: "You" })).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "Stackademy" })).toBeInTheDocument();
  });

  it("puts the assistant's avatar beside its banter", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      server.use(
        http.post(CONFIG_URL, () => HttpResponse.json({ data: configWithStyles })),
        http.post(PROMPT_URL, () => new Promise<Response>(() => {})),
      );
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<SmarterChat {...props} />);
      await screen.findByText("CS301 Applied AI");
      const avatars = screen.getAllByRole("img", { name: "Stanley" }).length;
      await send(user, "Any courses on AI?");
      await act(() => vi.advanceTimersByTimeAsync(BANTER_DELAY_MS));
      await waitFor(() => expect(screen.getAllByRole("img", { name: "Stanley" })).toHaveLength(avatars + 1));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("SmarterChat as a thread", () => {
  it("shows the messages, and each tool call as a step that opens", async () => {
    server.use(...historyHandlers);
    render(<SmarterChat {...props} layout="thread" headerInfo="openai (admin) gpt-test" />);
    expect(await screen.findByText("openai (admin) gpt-test")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "the catalogue" })).toBeInTheDocument();
    expect(screen.getByText("Do you offer any courses on AI?")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Done" }).length).toBeGreaterThan(0);
    expect(screen.getAllByText("OUT").length).toBeGreaterThan(0);
    const step = screen.getAllByRole("button", { expanded: false })[0];
    await userEvent.click(step);
    expect(step).toHaveAttribute("aria-expanded", "true");
  });

  it("says who went to work in the background, as plain text", async () => {
    const content = "App Builder Researcher is reading <b>the documentation</b>.";
    const chat_history = [
      { role: "smarter", content, smarter_source: "team", smarter_sent_at: "2026-12-25T10:00:00Z" },
    ];
    const history = { ...configWithHistory.history, chat_history };
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: { ...configWithHistory, history } })));
    render(<SmarterChat {...props} layout="thread" />);
    expect(await screen.findByText(content)).toBeInTheDocument();
  });
});

describe("SmarterChat's verbose configuration", () => {
  /** The config api's requests, as whether each asked for the diagnostic parts, with ?verbose=true. */
  function recordConfigRequests(): boolean[] {
    const requests: boolean[] = [];
    server.use(
      http.post(CONFIG_URL, ({ request }) => {
        const verbose = new URL(request.url).searchParams.get("verbose") === "true";
        requests.push(verbose);
        return HttpResponse.json({ data: verbose ? configWithHistory : leanConfig(configWithHistory) });
      }),
      http.post(PROMPT_URL, () => HttpResponse.json(promptResponse())),
    );
    return requests;
  }

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    document.cookie = "csrftoken=the-csrf-token; path=/";
  });

  it("asks for the diagnostic parts with verbose", async () => {
    const requests = recordConfigRequests();
    render(<SmarterChat {...props} verbose />);
    await screen.findByRole("link", { name: "the catalogue" });
    await waitFor(() => expect(requests).toEqual([true]));
  });

  it("never asks for the diagnostic parts without verbose, nor refreshes after a prompt", async () => {
    const requests = recordConfigRequests();
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByRole("link", { name: "the catalogue" });
    await send(user, "Any courses on AI?");
    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(requests).toEqual([false]);
  });

  it("fetches the diagnostic parts when verbose is turned on, and again after a prompt changed them", async () => {
    const requests = recordConfigRequests();
    const user = userEvent.setup();
    const onConfig = vi.fn();
    const { rerender } = render(<SmarterChat {...props} onConfig={onConfig} />);
    await screen.findByRole("link", { name: "the catalogue" });
    expect(requests).toEqual([false]);

    // a prompt without verbose doesn't refresh the configuration.
    await send(user, "Any courses on AI?");
    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(requests).toEqual([false]);

    rerender(<SmarterChat {...props} onConfig={onConfig} verbose />);
    await waitFor(() => expect(requests).toEqual([false, true]));
    await waitFor(() =>
      expect(onConfig).toHaveBeenLastCalledWith(
        expect.objectContaining({ history: expect.objectContaining({ prompt_tool_call_history: expect.any(Array) }) }),
      ),
    );

    // off, and on again: the diagnostic parts are current.
    rerender(<SmarterChat {...props} onConfig={onConfig} />);
    rerender(<SmarterChat {...props} onConfig={onConfig} verbose />);
    expect(requests).toEqual([false, true]);

    // a prompt with verbose refreshes them.
    await send(user, "And on databases?");
    await waitFor(() => expect(requests).toEqual([false, true, true]));
  });

  it("refetches the diagnostic parts that a prompt changed while verbose was off", async () => {
    const requests = recordConfigRequests();
    const user = userEvent.setup();
    const { rerender } = render(<SmarterChat {...props} verbose />);
    await screen.findByRole("link", { name: "the catalogue" });
    await waitFor(() => expect(requests).toEqual([true]));

    rerender(<SmarterChat {...props} />);
    await send(user, "Any courses on AI?");
    expect(await screen.findByText("We offer CS210 Artificial Intelligence, for $700.00.")).toBeInTheDocument();
    expect(requests).toEqual([true]);
    rerender(<SmarterChat {...props} verbose />);
    await waitFor(() => expect(requests).toEqual([true, true]));
  });
});
